import { between, createRandom } from '@/drawing/random';

/**
 * Flower heads, painted once to small off-screen canvases and stamped every frame.
 * A daisy is about 40 shapes; stamping it costs one `drawImage`.
 */
export type Sprite = {
  image: HTMLCanvasElement;
  /** Size in sprite units. The head is drawn at `scale` = wanted width / `width`. */
  width: number;
  height: number;
  /** Where the stem meets the head, in sprite units. */
  anchorX: number;
  anchorY: number;
  /** How far the head stands above that point, in sprite units. */
  rise: number;
};

type FlowerColors = {
  stem: string;
  petal: string;
  petalShade: string;
  heart: string;
  poppy: string;
};

const RESOLUTION = 2;

const paint = (
  width: number,
  height: number,
  anchor: [number, number],
  rise: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): Sprite => {
  const image = document.createElement('canvas');
  image.width = width * RESOLUTION;
  image.height = height * RESOLUTION;
  const ctx = image.getContext('2d');

  if (ctx) {
    ctx.scale(RESOLUTION, RESOLUTION);
    draw(ctx);
  }

  return { image, width, height, anchorX: anchor[0], anchorY: anchor[1], rise };
};

const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
  ctx.moveTo(x + radius, y);
  ctx.arc(x, y, radius, 0, Math.PI * 2);
};

/** Ox-eye daisy (pīpene). `tilt` 1 faces the viewer, lower values turn it towards the sky. */
const daisy = (colors: FlowerColors, tilt: number, seed: number) =>
  paint(80, 80, [40, 42], 2 + 36 * tilt, (ctx) => {
    const random = createRandom(seed);
    const petals = 21;

    ctx.save();
    ctx.translate(40, 40);
    ctx.scale(1, tilt);

    for (const [offset, fill] of [
      [0.5, colors.petalShade],
      [0, colors.petal],
    ] as const) {
      ctx.fillStyle = fill;
      for (let index = 0; index < petals; index += 1) {
        const length = between(random, 31, 36);
        ctx.save();
        ctx.rotate(((index + offset) / petals) * Math.PI * 2 + between(random, -0.05, 0.05));
        ctx.beginPath();
        ctx.ellipse(length * 0.56, 0, length * 0.44, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();

    ctx.fillStyle = colors.heart;
    ctx.beginPath();
    ctx.ellipse(40, 40 - (1 - tilt) * 5, 9.5, 9.5 * (0.5 + tilt * 0.5), 0, 0, Math.PI * 2);
    ctx.fill();
  });

/** Cow parsley: thin rays carrying a dome of tiny flowers. */
const umbel = (stem: string, flower: string, seed: number) =>
  paint(120, 84, [60, 82], 67, (ctx) => {
    const random = createRandom(seed);
    const rays = 17;
    const tips = Array.from({ length: rays }, (_, index) => {
      const spread = (index / (rays - 1)) * 2 - 1;
      const angle = spread * 1.12 + between(random, -0.04, 0.04);
      const length = (58 - Math.abs(spread) * 6) * between(random, 0.9, 1.06);
      return { x: 60 + Math.sin(angle) * length, y: 82 - Math.cos(angle) * length, angle };
    });

    ctx.strokeStyle = stem;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const { x, y, angle } of tips) {
      ctx.moveTo(60, 82);
      ctx.quadraticCurveTo(60 + Math.sin(angle * 0.7) * 30, 82 - Math.cos(angle * 0.7) * 34, x, y);
    }
    ctx.stroke();

    ctx.fillStyle = flower;
    ctx.beginPath();
    for (const { x, y } of tips) {
      for (let dot = 0; dot < 11; dot += 1) {
        const turn = random() * Math.PI * 2;
        const reach = Math.sqrt(random()) * 7.5;
        circle(ctx, x + Math.cos(turn) * reach, y + Math.sin(turn) * reach * 0.55 - 1, between(random, 0.8, 1.7));
      }
    }
    ctx.fill();
  });

/** A poppy seen from the side: a soft open cup. */
const poppy = (colors: FlowerColors) =>
  paint(64, 52, [32, 46], 40, (ctx) => {
    ctx.fillStyle = colors.poppy;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(32, 46);
    ctx.bezierCurveTo(14, 44, 8, 22, 18, 9);
    ctx.quadraticCurveTo(32, 3, 46, 9);
    ctx.bezierCurveTo(56, 22, 50, 44, 32, 46);
    ctx.fill();

    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(32, 46);
    ctx.bezierCurveTo(12, 47, 1, 30, 5, 14);
    ctx.bezierCurveTo(14, 13, 26, 20, 33, 32);
    ctx.bezierCurveTo(40, 20, 51, 12, 59, 15);
    ctx.bezierCurveTo(63, 31, 51, 47, 32, 46);
    ctx.fill();
  });

export type Sprites = {
  daisies: Sprite[];
  umbels: Sprite[];
  poppy: Sprite;
};

/** Gives the memory back at once. Safari would keep it until it next cleans up. */
export const dropSprites = ({ daisies, umbels, poppy: cup }: Sprites) => {
  for (const { image } of [...daisies, ...umbels, cup]) image.width = 0;
};

export const createSprites = (colors: FlowerColors): Sprites => ({
  daisies: [daisy(colors, 0.86, 3), daisy(colors, 0.6, 7), daisy(colors, 0.38, 11)],
  umbels: [umbel(colors.stem, colors.petal, 5), umbel(colors.stem, colors.petal, 21)],
  poppy: poppy(colors),
});
