/**
 * The site on a real iPhone, with real touches: lends a script on the Mac a finger on the phone and an
 * ear in the page. For what no browser on the Mac shows: flicks, Safari's own gestures and its Back
 * button, the keyboard, the bars that come and go, a phone held sideways.
 *
 *   npm run latest:prod                 # first a production build on http://localhost:4001
 *   npm run iphone                      # gets everything ready and stays, until Ctrl+C or --stop
 *   node scripts/iphone/tries/back.mjs  # then, beside it, any script that uses scripts/iphone/phone.mjs
 *   npm run iphone -- --stop            # ends it and takes the app off the phone
 *
 *   --site http://localhost:4000        # another address than 4001
 *   --page                              # no finger: only the page, on any phone that opens the address
 *
 * How to use it, and what to ask the owner first: `.claude/skills/iphone/SKILL.md`.
 */
import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { parseArgs } from 'node:util';

import { buildFinger, devicectl, findPhone, startFinger } from './iphone/finger.mjs';
import { readJson, sendJson, startProxy } from './iphone/proxy.mjs';

const { values: options } = parseArgs({
  options: {
    site: { type: 'string', default: 'http://localhost:4001' },
    page: { type: 'boolean', default: false },
    stop: { type: 'boolean', default: false },
  },
});

/** Scripts on the Mac talk to this one; the phone only sees the site. */
const CONTROL_PORT = 4777;
const SITE_PORT = 4778;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (options.stop) {
  const answer = await fetch(`http://localhost:${CONTROL_PORT}/stop`, { method: 'POST' }).catch(() => undefined);
  if (!answer) fail('It is not running.');
  console.log((await answer.json()).said);
  process.exit();
}

/** Where the phone finds this Mac: the phone's own hotspot first, then the network both are in. */
const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(({ family, internal, address }) => family === 'IPv4' && !internal && !address.startsWith('169.254.'))
  .map(({ address }) => address)
  .sort((a, b) => Number(b.startsWith('172.20.10.')) - Number(a.startsWith('172.20.10.')));
if (!addresses.length) fail('This Mac is in no network. Both need the same Wi-Fi, or the Mac the hotspot of the phone.');

if (!(await fetch(options.site).catch(() => undefined))) fail(`Nothing answers on ${options.site}.`);

const proxy = await startProxy({ site: options.site, port: SITE_PORT }).catch(() =>
  fail(`Port ${SITE_PORT} is taken: another thread may be using the phone. It ends with npm run iphone -- --stop`)
);
const address = `http://${addresses[0]}:${SITE_PORT}`;

let phone;
let finger;
let ending;

const end = () =>
  (ending ??= (async () => {
    if (!finger) return 'Ended.';
    try {
      await finger.stop();
      return 'Ended, and the app is off the phone.';
    } catch (error) {
      return `Ended, but the app may still be on the phone (delete "Hand" there): ${error.message.slice(0, 200)}`;
    }
  })());

const answers = {
  '/js': ({ js, wait }) => proxy.ask(js, wait),
  '/finger': ({ wait, ...job }) => finger?.do(job, wait) ?? { error: 'Started with --page: there is no finger.' },
  '/net': (change) => Object.assign(proxy.net, { delay: 0, down: false, match: '' }, change),
  '/state': () => ({ phone, address, pageSeenAgo: proxy.seenAgo() }),
  '/stop': async () => ({ said: await end() }),
};

const control = http.createServer(async (request, response) => {
  // Only scripts on this Mac: a web page open in a browser here would send an origin.
  const answer = request.headers.origin ? undefined : answers[request.url];
  if (!answer) {
    sendJson(response, { error: 'Unknown' }, 404);
    return;
  }
  try {
    sendJson(response, await answer(await readJson(request)));
  } catch (error) {
    sendJson(response, { error: error.message }, 500);
  }
  if (request.url === '/stop') process.exit();
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    console.log(await end());
    process.exit();
  });
}

if (!options.page) {
  try {
    phone = await findPhone();
    console.log(`${phone.name}: building the app and putting it on the phone …`);
    await buildFinger(phone.id);
    finger = await startFinger(phone.id);
    await devicectl(phone.id, 'process launch', '--payload-url', address, 'com.apple.mobilesafari');
  } catch (error) {
    if (finger) await end();
    fail(error.message);
  }
}
control.listen(CONTROL_PORT, '127.0.0.1');
console.log(options.page ? `Open ${address} on the phone.` : `Ready: ${options.site} is open on the phone as ${address}`);
