import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';

import { easeOut, type Frame, type Scene, smooth, step } from './scene';

const colors = tokens.color.craft;
const TAU = Math.PI * 2;

type Kind = 'grass' | 'globe' | 'shrub' | 'perennial';
type Plant = { kind: Kind; x: number; y: number; size: number; flower?: string };

/** From the back of the bed to the front; planted in this order. */
const PLANTS: readonly Plant[] = [
  { kind: 'grass', x: -0.44, y: 0.4, size: 0.78 },
  { kind: 'grass', x: 0.5, y: 0.41, size: 0.66 },
  { kind: 'globe', x: 0.06, y: 0.41, size: 0.72 },
  { kind: 'shrub', x: 0.3, y: 0.47, size: 0.25 },
  { kind: 'globe', x: -0.2, y: 0.45, size: 0.56 },
  { kind: 'shrub', x: -0.6, y: 0.51, size: 0.21 },
  { kind: 'perennial', x: 0.64, y: 0.54, size: 0.25, flower: colors.petal },
  { kind: 'perennial', x: -0.3, y: 0.56, size: 0.25, flower: colors.petal },
  { kind: 'perennial', x: 0.02, y: 0.58, size: 0.23, flower: colors.lupin },
  { kind: 'perennial', x: 0.36, y: 0.6, size: 0.25, flower: colors.petal },
];

const PLANTED = 0.9;

const drawGrass = ({ ctx, oval }: Frame, seed: number, sway: number) => {
  const random = createRandom(seed);
  ctx.lineCap = 'round';
  for (let blade = 0; blade < 24; blade += 1) {
    const lean = (blade - 11.5) / 12 + between(random, -0.08, 0.08);
    const high = between(random, 0.55, 0.88) * (1 - Math.abs(lean) * 0.3);
    ctx.strokeStyle = [colors.grassDeep, colors.grass, colors.grassLight][blade % 3]!;
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(lean * 0.05, 0);
    ctx.quadraticCurveTo(lean * 0.12, -high * 0.95, lean * 0.52 + sway * 0.07, -high * (0.86 - Math.abs(lean) * 0.3));
    ctx.stroke();
  }
  for (let plume = 0; plume < 7; plume += 1) {
    const lean = (plume - 3) / 7 + between(random, -0.04, 0.04);
    const high = between(random, 0.98, 1.2);
    const tip = lean * 0.62 + sway * 0.12;
    ctx.strokeStyle = colors.stoneShade;
    ctx.lineWidth = 0.008;
    ctx.beginPath();
    ctx.moveTo(lean * 0.06, -0.1);
    ctx.quadraticCurveTo(lean * 0.2, -high * 0.7, tip, -high);
    ctx.stroke();
    // A feathery plume, thinner towards the tip
    for (let tuft = 0; tuft < 9; tuft += 1) {
      const up = tuft / 8;
      const x = tip + (lean * 0.34 + sway * 0.05) * up * 0.4;
      const wide = 0.024 * (1 - up * 0.75);
      for (const side of [-1, 1]) oval(x + side * wide * 0.55, -high - up * 0.22, wide * 0.55, 0.026, tuft % 2 ? colors.sand : colors.stoneLight, side * 0.5 + lean * 0.4);
    }
  }
};

const drawGlobes = ({ ctx, line, oval }: Frame, seed: number, sway: number) => {
  const random = createRandom(seed);
  for (let leaf = 0; leaf < 8; leaf += 1) {
    const lean = (leaf - 3.5) / 4;
    ctx.fillStyle = leaf % 2 ? colors.grass : colors.grassDeep;
    ctx.beginPath();
    ctx.moveTo(-0.03, 0);
    ctx.quadraticCurveTo(lean * 0.16, -0.46, lean * 0.44 + sway * 0.03, -0.3 * (1.3 - Math.abs(lean)));
    ctx.quadraticCurveTo(lean * 0.12, -0.3, 0.03, 0);
    ctx.fill();
  }
  for (let stem = 0; stem < 5; stem += 1) {
    const lean = (stem - 2) * 0.13 + between(random, -0.03, 0.03);
    const high = between(random, 0.72, 1.12);
    const x = lean * 1.3 + sway * 0.1 * high;
    line([[lean * 0.3, 0], [x, -high]], colors.grass, 0.016);
    const size = between(random, 0.075, 0.1);
    oval(x, -high, size, size, colors.lupin);
    for (let dot = 0; dot < 16; dot += 1) {
      const [angle, far] = [random() * TAU, Math.sqrt(random()) * size * 1.02];
      oval(x + Math.cos(angle) * far, -high + Math.sin(angle) * far, 0.013, 0.013, dot % 3 ? colors.lupinLight : colors.petal);
    }
  }
};

const drawShrub = ({ oval }: Frame, seed: number, sway: number) => {
  const random = createRandom(seed);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let leaf = 0; leaf < 70; leaf += 1) {
      const [angle, far] = [Math.PI * random(), Math.sqrt(random()) * (pass ? 0.92 : 1)];
      const [x, up] = [Math.cos(angle) * far, Math.sin(angle) * far * 0.95];
      const light = up * 0.8 - x * 0.7 + between(random, -0.35, 0.35);
      const tone = pass ? (light > 0.75 ? colors.grassFar : light > 0.2 ? colors.grassLight : colors.grass) : colors.grassDeep;
      oval(x + sway * 0.04 * up, -up - 0.05, between(random, 0.1, 0.15), between(random, 0.06, 0.09), tone, between(random, -1.2, 1.2));
    }
  }
};

const drawPlant = (frame: Frame, plant: Plant, index: number) => {
  const { ctx, done, wind, perennial } = frame;
  const set = step(done, (index / PLANTS.length) * PLANTED * 0.86, 0.17);
  if (!set) return;
  // Comes up a touch too far and settles.
  const grown = easeOut(set) + Math.sin(set * Math.PI) * 0.05;
  const sway = wind(plant.x, index * 1.7);
  ctx.save();
  ctx.translate(plant.x, plant.y);
  if (plant.kind === 'perennial') perennial(80 + index, plant.size, sway, grown, plant.flower ?? colors.petal);
  else {
    ctx.scale(plant.size * grown, plant.size * grown);
    const draw = { grass: drawGrass, globe: drawGlobes, shrub: drawShrub }[plant.kind];
    draw(frame, 90 + index, sway);
  }
  ctx.restore();
};

/** Finds the bed once it is planted and goes from flower to flower. */
const drawButterfly = ({ ctx, done, seconds, oval, line }: Frame) => {
  const near = smooth(step(done, 0.88, 0.12));
  if (!near) return;
  const way = seconds * 0.22;
  const x = 0.1 + Math.sin(way) * 0.42 + Math.sin(way * 2.7) * 0.07 + (1 - near) * 0.9;
  const y = -0.2 + Math.sin(way * 1.6 + 1) * 0.12 + Math.sin(seconds * 2.3) * 0.02 - (1 - near) * 0.4;
  const open = 0.3 + 0.7 * Math.abs(Math.sin(seconds * 7));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.35 * Math.cos(way));
  for (const side of [-1, 1]) {
    oval(side * 0.026 * open, -0.012, 0.03 * open, 0.033, colors.gold, side * 0.5);
    oval(side * 0.019 * open, 0.02, 0.021 * open, 0.023, colors.terracotta, side * -0.4);
  }
  line([[0, -0.028], [0, 0.03]], colors.soil, 0.009);
  ctx.restore();
};

const inside = ({ ctx, oval }: Frame) => {
  const lawn = ctx.createLinearGradient(0, 0.3, 0, 1);
  lawn.addColorStop(0, colors.grassFar);
  lawn.addColorStop(1, colors.grass);
  ctx.fillStyle = lawn;
  ctx.beginPath();
  ctx.moveTo(-1, 0.36);
  ctx.quadraticCurveTo(0, 0.24, 1, 0.38);
  ctx.lineTo(1, 1);
  ctx.lineTo(-1, 1);
  ctx.fill();

  oval(0.02, 0.51, 0.84, 0.145, colors.soilDeep);
  oval(0.02, 0.5, 0.83, 0.14, colors.soil);
  const random = createRandom(4);
  for (let clod = 0; clod < 80; clod += 1) {
    const [angle, far] = [random() * TAU, Math.sqrt(random()) * 0.95];
    const size = between(random, 0.006, 0.013);
    oval(0.02 + Math.cos(angle) * far * 0.8, 0.5 + Math.sin(angle) * far * 0.13, size * 1.5, size, clod % 3 ? colors.soilLight : colors.soilDeep);
  }
};

/** A bed is planted from the back to the front, and the first butterfly comes. */
export const bed: Scene = {
  ms: 7500,
  inside,
  over: (frame) => {
    PLANTS.forEach((plant, index) => drawPlant(frame, plant, index));
    drawButterfly(frame);
  },
};
