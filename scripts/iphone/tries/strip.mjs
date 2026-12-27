/**
 * The strip behind Safari's address bar: the page has to go on there, in every moment. It used to turn
 * solid while something covered the screen or changed the page (`src/design-system/wholeScreen.ts`,
 * `src/utils/pageChange/pageSheet.ts`). Only a film shows it, no script in the page can. Needs ffmpeg.
 */
import { execFileSync } from 'node:child_process';

import { backButton, film, js, play, sleep, tap, visit } from '../phone.mjs';

const [WIDTH, FPS] = [215, 60];
/** Of a screen of 430 by 932 points: from just above the bar to the end. One row of the small picture is two points. */
const [FROM, HEIGHT] = [822, 55];
/** Where the page is cut off, above the whole bar and above the small one, and the rows below that show no bar. */
const ENDS = [
  { row: 6, free: [6, 7, 8, 9, 10, 11, 12, 48, 49, 50, 51, 52] },
  { row: 26, free: [27, 28, 29, 30, 31, 32, 48, 49, 50, 51, 52] },
];

const loadedAt = () => js('return performance.timeOrigin');

const MOMENTS = {
  'into a project and back': ['/projects', async (i) => {
    await js(`scrollTo(0, ${300 + i * 600})`);
    await sleep(500);
    await tap('main a[href^="/projects/"]');
    await sleep(1400);
    const there = await loadedAt();
    await play(await backButton());
    await sleep(1200);
    return there;
  }],
  'the filter': ['/projects', async () => {
    await tap(`main button[aria-pressed="false"]`);
    await sleep(1300);
  }],
  'the menu': ['/about', async (i) => {
    await js(`scrollTo(0, ${i * 700})`);
    await sleep(400);
    await tap('header button[aria-controls="mobile-nav"]');
    await sleep(1000);
    await tap('#mobile-nav button');
    await sleep(900);
  }],
};

/** How many frames have one flat colour in the strip while the page above it ends in a line. */
const solidFrames = (file) => {
  const scale = `fps=${FPS},scale=430:-2,crop=430:${HEIGHT * 2}:0:${FROM},scale=${WIDTH}:${HEIGHT}:flags=area`;
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', scale, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 2 ** 30 });
  const size = WIDTH * HEIGHT * 3;
  const columns = Array.from({ length: WIDTH }, (_, x) => x);

  const isSolid = (frame) => {
    const at = (x, y, colour) => raw[frame * size + (y * WIDTH + x) * 3 + colour];
    return ENDS.some(({ row, free }) => {
      const isFlat = [0, 1, 2].every((colour) => {
        const values = free.flatMap((y) => columns.map((x) => at(x, y, colour))).sort((a, b) => a - b);
        return values[Math.floor(values.length * 0.995)] - values[Math.floor(values.length * 0.005)] < 10;
      });
      const cut = columns.filter((x) => [0, 1, 2].some((colour) => Math.abs(at(x, row - 1, colour) - at(x, row, colour)) > 9));
      return isFlat && cut.length > WIDTH * 0.04;
    });
  };
  return Array.from({ length: Math.floor(raw.length / size) }, (_, frame) => frame).filter(isSolid).length;
};

if ((await js('return `${screen.width} ${screen.height}`')) !== '430 932') throw new Error('Measure `FROM` and `ENDS` for this phone first');

let wrong = 0;
for (const [name, [address, go]] of Object.entries(MOMENTS)) {
  await visit(address);
  const filmed = film(`strip-${name.replaceAll(' ', '-')}`, 20);
  await sleep(1800);
  // Right after a new build Next loads pages anew, and then nothing moves that could go wrong.
  let anew = 0;
  for (let i = 0; i < 5; i++) {
    const here = await loadedAt();
    const there = (await go(i)) ?? here;
    if (there !== here) anew += 1;
  }
  const solid = solidFrames(await filmed);
  // Shorter than anyone sees, and a dark section that ends right there looks the same to a script.
  const right = solid < 5 && !anew;
  if (!right) wrong += 1;
  console.log(right ? 'ok ' : 'BAD', name.padEnd(24), `five times, solid for ${Math.round((solid * 1000) / FPS)} ms`, anew ? `(${anew} loaded anew: run it again)` : '');
}
process.exit(wrong ? 1 : 0);
