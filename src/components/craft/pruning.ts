import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';

import { easeOut, type Frame, type Scene, smooth, step } from './scene';

const colors = tokens.color.craft;

const BALL = { x: -0.08, y: -0.16, radius: 0.47 } as const;
const FOOT = 0.56;

const toneAt = (light: number) =>
  light > 0.62 ? colors.grassFar : light > 0.2 ? colors.grassLight : light > -0.32 ? colors.grass : colors.grassDeep;

const LEAVES = (() => {
  const random = createRandom(6);
  return Array.from({ length: 560 }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random()) * 0.97;
    const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
    const isShade = index < 170;
    return {
      x: x * BALL.radius,
      y: y * BALL.radius,
      size: isShade ? between(random, 0.04, 0.055) : between(random, 0.022, 0.034),
      angle: between(random, -1.3, 1.3),
      tone: toneAt(x * 0.35 - y * 0.8 + between(random, -0.5, 0.5) - (isShade ? 0.75 : 0)),
    };
  });
})();

/** Everything that has grown out of shape, cut from the left over the top to the right. */
const SHOOTS = (() => {
  const random = createRandom(23);
  return Array.from({ length: 44 }, (_, index) => {
    const share = index / 43;
    const angle = Math.PI * (0.94 + share * 1.12) + between(random, -0.04, 0.04);
    return {
      angle,
      long: between(random, 0.11, 0.26),
      bend: between(random, -0.35, 0.35),
      cutAt: 0.12 + share * 0.54 + between(random, 0, 0.02),
      turns: between(random, -2.4, 2.4),
      restY: FOOT + between(random, -0.01, 0.12),
      light: Math.sin(-angle) * 0.7 + Math.cos(angle) * 0.3,
    };
  });
})();

const FALL = 0.12;

const drawShoot = ({ ctx, done, line, oval, wind }: Frame, shoot: (typeof SHOOTS)[number], index: number) => {
  const { angle, long, bend, cutAt, turns, restY, light } = shoot;
  const fallen = step(done, cutAt, FALL);
  const gone = step(done, cutAt + FALL * 1.5, 0.1);
  if (gone >= 1) return;
  const [x, y] = [BALL.x + Math.cos(angle) * BALL.radius * 0.95, BALL.y + Math.sin(angle) * BALL.radius * 0.95];
  ctx.save();
  ctx.globalAlpha *= 1 - gone;
  ctx.translate(x + fallen * Math.cos(angle) * 0.05, y + (restY - y) * fallen * fallen);
  ctx.rotate(angle + turns * fallen + (fallen ? 0 : wind(x, index) * 0.05));
  line([[0, 0], [long * 0.55, bend * long * 0.3], [long, bend * long]], colors.grass, 0.009);
  for (let leaf = 0; leaf < 7; leaf += 1) {
    const share = 0.2 + leaf * 0.13;
    const side = leaf % 2 ? 1 : -1;
    oval(long * share, bend * long * share ** 1.4 + side * 0.017, 0.025, 0.012, toneAt(light + (side > 0 ? 0.15 : -0.2)), side * 0.6);
  }
  ctx.restore();
};

/** Leans on the basket. */
const drawShears = ({ ctx, line, shape, oval }: Frame) => {
  ctx.save();
  ctx.translate(0.37, 0.6);
  ctx.rotate(0.2);
  shape([[-0.012, 0], [-0.03, -0.24], [0.006, -0.27], [0.012, 0]], colors.stone);
  shape([[0, 0], [0.034, -0.24], [-0.006, -0.27], [-0.008, 0]], colors.stoneShade);
  ctx.lineCap = 'round';
  line([[-0.004, -0.25], [-0.045, -0.36], [-0.05, -0.5]], colors.wood, 0.024);
  line([[0.004, -0.25], [0.05, -0.36], [0.058, -0.5]], colors.wood, 0.024);
  oval(0, -0.255, 0.014, 0.014, colors.soilDeep);
  ctx.restore();
};

const drawBasket = ({ ctx, done, line, shape, oval }: Frame) => {
  const full = smooth(step(done, 0.3, 0.7));
  ctx.save();
  ctx.translate(0.58, 0.62);
  ctx.globalAlpha = 0.22;
  oval(0.02, 0.005, 0.24, 0.03, colors.soil);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.018;
  ctx.beginPath();
  ctx.ellipse(0, -0.2, 0.165, 0.19, 0, Math.PI, 0);
  ctx.stroke();
  // Fills up with what has been cut
  const random = createRandom(41);
  for (let leaf = 0; leaf < 60; leaf += 1) {
    const x = between(random, -0.17, 0.17);
    const y = -0.17 - full * 0.1 * (1 - (x / 0.2) ** 2) * random();
    if (random() > full * 1.2) continue;
    oval(x, y, 0.028, 0.014, [colors.grassDeep, colors.grass, colors.grassLight][leaf % 3]!, between(random, -1.4, 1.4));
  }
  shape([[-0.2, -0.2], [0.2, -0.2], [0.155, 0], [-0.155, 0]], colors.straw);
  for (let row = 0; row < 4; row += 1) {
    const [y, half] = [-0.175 + row * 0.047, 0.194 - row * 0.0105];
    line([[-half, y], [half, y]], colors.wood, 0.006);
  }
  for (let rib = -3; rib <= 3; rib += 1) line([[rib * 0.056, -0.2], [rib * 0.044, 0]], colors.wood, 0.006);
  line([[-0.205, -0.2], [0.205, -0.2]], colors.wood, 0.022);
  ctx.restore();
};

const inside = (frame: Frame) => {
  const { ctx, oval } = frame;
  const lawn = ctx.createLinearGradient(0, 0.36, 0, 1);
  lawn.addColorStop(0, colors.grassFar);
  lawn.addColorStop(1, colors.grass);
  ctx.fillStyle = lawn;
  ctx.beginPath();
  ctx.moveTo(-1, 0.42);
  ctx.quadraticCurveTo(0, 0.3, 1, 0.44);
  ctx.lineTo(1, 1);
  ctx.lineTo(-1, 1);
  ctx.fill();
  ctx.globalAlpha = 0.22;
  oval(BALL.x + 0.12, FOOT + 0.005, 0.5, 0.045, colors.soil);
  ctx.globalAlpha = 1;
};

const over = (frame: Frame) => {
  const { ctx, done, line, oval, wind } = frame;
  const open = easeOut(done * 9);
  ctx.save();
  ctx.globalAlpha *= open;
  ctx.lineCap = 'round';
  line([[BALL.x + 0.01, FOOT], [BALL.x, BALL.y + 0.3]], colors.bark, 0.055);
  line([[BALL.x - 0.012, FOOT - 0.01], [BALL.x - 0.018, BALL.y + 0.3]], colors.barkLight, 0.01);

  const lean = wind(BALL.x, 0) * 0.006;
  ctx.save();
  ctx.transform(1, 0, -lean, 1, lean * FOOT, 0);
  SHOOTS.forEach((shoot, index) => {
    if (done < shoot.cutAt) drawShoot(frame, shoot, index);
  });
  oval(BALL.x, BALL.y, BALL.radius * 0.97, BALL.radius * 0.97, colors.grassDeep);
  for (const { x, y, size, angle, tone } of LEAVES) oval(BALL.x + x, BALL.y + y, size, size * 0.58, tone, angle);
  ctx.restore();

  drawBasket(frame);
  drawShears(frame);
  SHOOTS.forEach((shoot, index) => {
    if (done >= shoot.cutAt) drawShoot(frame, shoot, index);
  });
  ctx.restore();
};

/** An overgrown shrub gets its shape back, and the basket fills. */
export const pruning: Scene = { ms: 8500, inside, over };
