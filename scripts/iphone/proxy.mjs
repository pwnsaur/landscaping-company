/**
 * Passes the site on to the phone and adds a small script to every page. Through it a script on the Mac
 * can ask the page anything (`ask`) and slow down or cut its network (`net`). The site itself is not changed.
 */
import http from 'node:http';

/** Runs in every page: fetches the next question, answers it, and keeps the errors of the page in `__errors`. */
const inPage = () => {
  if (window.__asked) return;
  window.__asked = true;
  window.__errors = [];
  addEventListener('error', (event) => window.__errors.push(String(event.message)));
  addEventListener('unhandledrejection', (event) => window.__errors.push(`rejection ${event.reason}`));
  const complain = console.error;
  console.error = (...what) => {
    window.__errors.push(`console ${what.map(String).join(' ').slice(0, 300)}`);
    complain(...what);
  };

  const rest = (ms) => new Promise((done) => setTimeout(done, ms));
  const plain = (value) => {
    try {
      return JSON.parse(JSON.stringify(value === undefined ? null : value));
    } catch {
      return String(value);
    }
  };

  (async () => {
    let answer = {};
    for (;;) {
      // Only the page being looked at answers, not one in another tab.
      if (document.hidden && !answer.id) {
        await rest(200);
        continue;
      }
      try {
        const reply = await fetch('/__page', { method: 'POST', body: JSON.stringify(answer) });
        const question = await reply.json();
        answer = {};
        if (!question.js) continue;
        answer.id = question.id;
        try {
          answer.value = plain(await (0, eval)(`(async () => {${question.js}\n})()`));
        } catch (error) {
          answer.error = `${error} ${error?.stack ?? ''}`;
        }
      } catch {
        await rest(500); // the network is cut, or the page is being left
      }
    }
  })();
};

const HOLD_MS = 20_000;
/** Every page gets a number, so that a new one can be told from the one before it. */
const script = (number) => `<script>window.__number = ${number};(${inPage})()</script>`;

/** The owner may look at the same address on the Mac meanwhile. That page must not answer for the phone. */
const isPhone = ({ headers }) => /Mobi/.test(headers['user-agent'] ?? '');

export const readJson = async (request) => {
  let text = '';
  for await (const part of request) text += part;
  return text ? JSON.parse(text) : {};
};

export const sendJson = (response, value, status = 200) => {
  response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  response.end(JSON.stringify(value));
};

export const startProxy = async ({ site, port }) => {
  const target = new URL(site);
  const net = { delay: 0, down: false, match: '' };
  const questions = [];
  const waiting = new Map();
  let lastId = 0;
  let lastSeen = 0;
  let pagesSent = 0;
  let page; // the page that holds a request open, waiting for a question

  const handOver = () => {
    if (!page || !questions.length) return;
    const { response, timer } = page;
    page = undefined;
    clearTimeout(timer);
    sendJson(response, questions.shift());
  };

  const pageAsks = async (request, response) => {
    const { id, ...answer } = await readJson(request);
    lastSeen = Date.now();
    waiting.get(id)?.(answer);
    if (page) {
      clearTimeout(page.timer);
      sendJson(page.response, {});
    }
    const mine = { response };
    const forget = () => {
      clearTimeout(mine.timer);
      if (page === mine) page = undefined;
    };
    mine.timer = setTimeout(() => {
      forget();
      sendJson(response, {});
    }, HOLD_MS);
    response.on('close', forget);
    page = mine;
    handOver();
  };

  /** Runs `js` in the page (the inside of an async function) and gives back what it returns. */
  const ask = (js, wait = 12_000) =>
    new Promise((resolve) => {
      const question = { id: ++lastId, js };
      const finish = (answer) => {
        clearTimeout(timer);
        waiting.delete(question.id);
        if (questions.includes(question)) questions.splice(questions.indexOf(question), 1);
        resolve(answer);
      };
      const timer = setTimeout(() => finish({ error: `The page did not answer: ${js.slice(0, 80)}` }), wait);
      waiting.set(question.id, finish);
      questions.push(question);
      handOver();
    });

  const passOn = (request, response) => {
    const headers = { ...request.headers, 'x-forwarded-host': request.headers.host };
    const isPage = (headers.accept ?? '').startsWith('text/html') && !headers.rsc;
    if (isPage) for (const name of ['accept-encoding', 'if-none-match', 'if-modified-since']) delete headers[name];

    const { hostname, port: targetPort } = target;
    const onward = http.request(
      { hostname, port: targetPort, path: request.url, method: request.method, headers },
      async (reply) => {
        if (!isPage || !(reply.headers['content-type'] ?? '').includes('text/html')) {
          response.writeHead(reply.statusCode, reply.headers);
          reply.pipe(response);
          return;
        }
        let html = '';
        reply.setEncoding('utf8');
        for await (const part of reply) html += part;
        html = html.replace(/<head[^>]*>/, (head) => (isPhone(request) ? head + script(++pagesSent) : head));
        const kept = { ...reply.headers };
        for (const name of ['content-length', 'transfer-encoding', 'etag']) delete kept[name];
        // Without this the phone shows pages of an earlier build.
        response.writeHead(reply.statusCode, { ...kept, 'cache-control': 'no-store' });
        response.end(html);
      }
    );
    onward.on('error', () => response.destroy());
    request.pipe(onward);
  };

  const server = http.createServer((request, response) => {
    if (request.url === '/__page') {
      if (!isPhone(request)) {
        // Opened before the tool was: it asks again after every answer.
        setTimeout(() => sendJson(response, {}), HOLD_MS);
        return;
      }
      pageAsks(request, response).catch(() => response.destroy());
      return;
    }
    // A test must never send a real message.
    if (request.url.startsWith('/api/send-mail')) {
      sendJson(response, { success: false, status: 'unavailable' }, 503);
      return;
    }
    const concerned = !net.match || new RegExp(net.match).test(request.url + (request.headers.rsc ? ' rsc' : ''));
    if (net.down && concerned) request.socket.destroy();
    else setTimeout(() => passOn(request, response), concerned ? net.delay : 0);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', resolve);
  });

  /** Waits until a page that is sent after `open` was called answers. */
  const newPage = async (open, wait = 20_000) => {
    const before = pagesSent;
    const until = Date.now() + wait;
    await open();
    while (Date.now() < until) {
      const { value } = await ask('return window.__number', 2000);
      if (value > before) return;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error('The page did not open on the phone. Are the phone and this Mac in the same network?');
  };

  return { ask, net, newPage, seenAgo: () => (lastSeen ? Date.now() - lastSeen : undefined), close: () => server.close() };
};
