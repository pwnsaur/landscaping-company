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

/** Down the whole page and back up, so everything that loads or appears on the way is there. */
export const walkDown = async (page, pause = 120) => {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round((page.viewportSize()?.height ?? 800) * 0.8);
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(pause);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(pause);
};
