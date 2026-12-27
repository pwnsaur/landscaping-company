/**
 * Back while a page still glides from a flick: the page put back has to stand where it was left, to the
 * pixel (`src/utils/pageChange/pageReturn.ts`). Safari on the Mac and Chrome don't show what an iPhone does here.
 * Also the shape of a try to copy: get there, touch, look at the frames, say what came out.
 */
import { backButton, edgeSwipe, errors, flick, js, play, record, sleep, tap, visit } from '../phone.mjs';

const LEFT_AT = 1500;
/** The address changes a few frames before the page does. In every good try on the phone it stood after 70 ms. */
const THERE_MS = 100;
const WAYS = [
  ['button, 0.2 s after the flick', () => backButton(0.2)],
  ['button, 0.28 s after', () => backButton(0.28)],
  ['button, 0.45 s after', () => backButton(0.45)],
  ['button, 0.8 s after', () => backButton(0.8)],
  ['swipe from the edge', () => edgeSwipe(0.35)],
];

let wrong = 0;
await visit('/projects');
for (const [name, goBack] of WAYS) {
  if ((await js('return location.pathname')) !== '/projects') await visit('/projects');
  await js(`scrollTo(0, ${LEFT_AT})`);
  await sleep(500);
  await tap('main a[href^="/projects/"]');
  await sleep(1600);
  const opened = await js('return location.pathname');
  await js('scrollTo(0, 2500)');
  await sleep(300);

  const back = await goBack();
  const frames = await record(() => play(flick('up'), back), { after: 1800 });
  const returned = frames.filter(({ path }) => path === '/projects');
  const places = returned.map(({ y }) => y).filter((y, index, all) => y !== all[index - 1]);
  // Every frame counts, not only the last: a page that hops and then stands has been seen hopping.
  const seen = returned.filter(({ ms }) => ms - returned[0].ms > THERE_MS).map(({ y }) => Math.abs(y - LEFT_AT));
  const off = seen.length ? Math.max(...seen) : Infinity;
  const right = opened !== '/projects' && off <= 1;
  if (!right) wrong += 1;
  console.log(right ? 'ok ' : 'BAD', name.padEnd(30), `${opened} → ${places.slice(0, 8).join(' ')} … ${places.at(-1)}, off by ${off}`);
}
console.log('errors in the page:', await errors());
process.exitCode = wrong ? 1 : 0;
