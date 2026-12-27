/** Chrome, the same way for every script of the review, and the stand-ins that keep a review from sending mail. */
import { chromium } from 'playwright-core';

export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
export const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };

export const launch = () => chromium.launch({ channel: 'chrome' });

/**
 * The contact form without Google and without mail: reCAPTCHA is a stand-in that hands out a token,
 * and `/api/send-mail` is answered here. Nothing leaves the machine. `answer` is what the server would say:
 * `{ status: 200, body: { success: true, status: 'sent' } }`, a failure, or `'hang'`.
 */
export const standInForMail = async (page, answer = { status: 200, body: { success: true, status: 'sent' } }) => {
  const sent = [];
  await page.route('**/recaptcha/api.js*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'window.grecaptcha={ready:function(run){run()},execute:function(){return Promise.resolve("review-token")}};',
    })
  );
  await page.route('**/api/send-mail', async (route) => {
    sent.push(route.request().postDataJSON());
    if (answer === 'hang') return;
    if (answer === 'offline') return route.abort('internetdisconnected');
    await route.fulfill({ status: answer.status, contentType: 'application/json', body: JSON.stringify(answer.body) });
  });
  return sent;
};

/**
 * Runs the jobs a few at a time and gives what each returned, in the order of the jobs. More at a time
 * would only wait for each other.
 */
export const inTurns = async (jobs, count = 4) => {
  const results = [];
  const waiting = [...jobs.entries()];
  await Promise.all(
    Array.from({ length: count }, async () => {
      for (let next = waiting.shift(); next; next = waiting.shift()) results[next[0]] = await next[1]();
    })
  );
  return results;
};

/** Down the whole page and back up, so everything that loads or appears on the way is there. */
export const walkDown = async (page, ms = 120, pause = (time) => page.waitForTimeout(time)) => {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round((page.viewportSize()?.height ?? 800) * 0.8);
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await pause(ms);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await pause(ms);
};

export const fillForm = async (page) => {
  const values = { name: 'Review', email: 'review@example.com', phone: '+371 20000000', message: 'A message that is never sent anywhere.' };
  for (const [id, value] of Object.entries(values)) await page.locator(`#${id}`).fill(value);
};
