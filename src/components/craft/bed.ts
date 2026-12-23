import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';

import { drawLand } from './land';
import { type Frame, type Scene, smooth, step } from './scene';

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
  const grown = smooth(step(done, (index / PLANTS.length) * 0.62, 0.38));
  if (!grown) return;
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

const SOIL = { x: 0.02, y: 0.5, wide: 0.8, high: 0.115 } as const;

const ground = (frame: Frame) => {
  const { oval } = frame;
  drawLand(frame);
  oval(SOIL.x, SOIL.y, SOIL.wide, SOIL.high, colors.soilLight);
  const random = createRandom(4);
  for (let clod = 0; clod < 70; clod += 1) {
    const [angle, far] = [random() * TAU, Math.sqrt(random()) * 0.94];
    const size = between(random, 0.005, 0.01);
    oval(SOIL.x + Math.cos(angle) * far * SOIL.wide, SOIL.y + Math.sin(angle) * far * SOIL.high, size * 1.5, size, clod % 3 ? colors.subsoil : colors.soil);
  }
};

/** A bed is planted from the back to the front. */
export const bed: Scene = {
  ms: 6500,
  ground,
  fade: { from: 0.38, to: 0.84 },
  work: (frame) => PLANTS.forEach((plant, index) => drawPlant(frame, plant, index)),
};
