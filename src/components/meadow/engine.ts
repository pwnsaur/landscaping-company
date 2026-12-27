import { wantsStill } from '@/design-system';
import { breezeAt } from '@/drawing/breeze';
import { between, createRandom, type Random } from '@/drawing/random';
import { openStage } from '@/drawing/stage';
import { onNewVisit } from '@/utils/pageChange/pageReturn';

import { type Planted, plantedIn, rememberPlanted } from './planted';
import { createPlant, drawPlants, growthAt, type Plant, type PlantKind, type Pose, reachOf, settleHeight } from './plants';
import { SCENES, type LayerSpec, type SceneName, type SceneSpec } from './scenes';
import { createSprites, dropSprites, type Sprites } from './sprites';

type Layer = { spec: LayerSpec; plants: Plant[] };

type Seed = { x: number; y: number; radius: number; drift: number; phase: number };

/** Phones: a flatter meadow with slightly smaller flowers. */
const NARROW_BELOW = 768;
const NARROW_SCALE = 0.85;
/** Long gaps (tab in the background) must not make the springs or the growth jump. */
const MAX_SPRING_STEP_S = 0.05;
const MAX_STEP_MS = 250;
const FULLY_GROWN_MS = 60_000;
/** How far the strongest gust bends a plant, as a share of its height. */
const GUST_BEND = 0.22;
/** A press that moves further or lasts longer than this is something else. */
const PRESS_MOVE = 10;
const PRESS_MS = 600;

const heightAt = (profile: SceneSpec['wide'], position: number) => {
  const next = profile.findIndex(([at]) => at >= position);
  if (next <= 0) return profile[Math.max(next, 0)]![1];
  const [fromAt, from] = profile[next - 1]!;
  const [toAt, to] = profile[next]!;
  const share = (position - fromAt) / (toAt - fromAt);
  return from + (to - from) * (0.5 - Math.cos(share * Math.PI) / 2);
};

const profileOf = (scene: SceneSpec, width: number) => (width < NARROW_BELOW ? scene.narrow : scene.wide);

const pickKind = (random: Random, mix: LayerSpec['mix']): PlantKind => {
  const entries = Object.entries(mix) as [PlantKind, number][];
  let roll = random() * entries.reduce((sum, [, odds]) => sum + odds, 0);
  for (const [kind, odds] of entries) {
    roll -= odds;
    if (roll <= 0) return kind;
  }
  return entries[0]![0];
};

const spritesFor = ({ colors }: Pick<LayerSpec, 'colors'>) => createSprites({ ...colors, stem: colors.stems[0]! });

type Ground = { scene: SceneSpec; width: number; height: number; random: Random };

const plantLayer = (spec: LayerSpec, sprites: Sprites, { scene, width, height, random }: Ground): Layer => {
  const profile = profileOf(scene, width);
  const base = height * (1 - spec.rise) + 4;
  const plants: Plant[] = [];

  const add = (kind: PlantKind, x: number, tall: number) => {
    const position = Math.min(1, Math.max(0, x / width));
    plants.push(
      createPlant({
        kind,
        x,
        base,
        height: heightAt(profile, position) * height * spec.reach * tall,
        random,
        sprites,
        tones: spec.colors.stems.length,
        // Grows in a slow wave across the meadow, never all at once.
        start: spec.delay + position * 500 + random() * 700,
      })
    );
  };

  for (let x = -10; x < width + 10; x += spec.bladeEvery * between(random, 0.5, 1.5)) {
    add('blade', x, between(random, 0.35, 0.78));
  }
  for (let x = -10; x < width + 10; x += spec.flowerEvery * between(random, 0.45, 1.55)) {
    const kind = pickKind(random, spec.mix);
    add(kind, x, kind === 'fern' ? between(random, 0.5, 0.75) : between(random, 0.62, 1.04));
  }

  return { spec, plants };
};

/** Two slow waves travelling with the wind, a quicker flutter, and gusts that come and go. */
const windAt = (x: number, phase: number, seconds: number) => {
  const gust = 0.65 + 0.35 * Math.sin(seconds * 0.21 - x * 0.0012);
  return (
    gust *
    (0.032 * Math.sin(seconds * 0.62 - x * 0.0042) +
      0.018 * Math.sin(seconds * 1.07 - x * 0.0075 + 1.7) +
      0.007 * Math.sin(seconds * 2.1 + phase))
  );
};

/**
 * Grows a meadow on the canvas and keeps it moving in the wind while it is on screen; the visitor's
 * scrolling adds gusts (`drawing/breeze`). Press it and a flower grows there, taller for a press higher
 * up, but never far above its neighbours (`settleHeight`).
 * `isGrown` skips the growing. With reduced motion it draws the grown meadow once. Returns a cleanup function.
 */
export const growMeadow = (
  canvas: HTMLCanvasElement,
  sceneName: SceneName,
  { isGrown = false }: { isGrown?: boolean } = {}
): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const scene: SceneSpec = SCENES[sceneName];
  const isStill = wantsStill();

  let width = 0;
  let height = 0;
  let layers: Layer[] = [];
  let planted: Plant[] = [];
  /** When each of the visitor's flowers began to grow here: a new size must not start them again or finish them. */
  const plantedAt = new Map<Planted, number>();
  const layerSprites = scene.layers.map(spritesFor);
  let plantedSprites: Sprites | undefined;
  /** How far up the canvas the tallest flower of the meadow itself reaches. */
  let tallest = 0;
  let seeds: Seed[] = [];
  let elapsed = isStill || isGrown ? FULLY_GROWN_MS : 0;

  const sizeOfHeads = () => (width < NARROW_BELOW ? NARROW_SCALE : 1);

  /** Of the kinds a visitor can plant; the tall grasses between them don't count, unless there is nothing else. */
  const findTallest = () => {
    const all = layers.flatMap(({ spec, plants }) =>
      plants.map((plant) => ({
        isFlower: plant.kind in (scene.planted?.mix ?? {}),
        reach: height - plant.base + reachOf(plant, spec.scale * sizeOfHeads()),
      }))
    );
    const flowers = all.filter(({ isFlower }) => isFlower);
    // A flower head may not be cut off by the edge of the canvas either.
    return Math.min(height, Math.max(0, ...(flowers.length ? flowers : all).map(({ reach }) => reach)));
  };

  /** One of the visitor's own flowers, at its place on this canvas. */
  const growPlanted = (flower: Planted, start: number) => {
    const { kind, x, height: tall, seed } = flower;
    const { scale } = scene.planted!;
    plantedAt.set(flower, start);
    const random = createRandom(seed);
    const base = height + 4;
    const below = base - height;
    const around = heightAt(profileOf(scene, width), x) * height + below;
    const plant = createPlant({
      kind,
      x: x * width,
      base,
      height: around,
      random,
      sprites: (plantedSprites ??= spritesFor(scene.planted!)),
      tones: 1,
      start,
    });
    // Upright enough to flower above the place that was pressed.
    plant.lean *= 0.5;
    plant.curl = -plant.lean;
    settleHeight(plant, {
      pressed: tall * height + below,
      around,
      tallest: tallest + below,
      scale: scale * sizeOfHeads(),
      random,
    });
    return plant;
  };

  const plantAll = () => {
    const random = createRandom(scene.seed);
    layers = scene.layers.map((spec, index) => plantLayer(spec, layerSprites[index]!, { scene, width, height, random }));
    tallest = findTallest();
    planted = plantedIn(sceneName).map((flower) =>
      growPlanted(flower, plantedAt.get(flower) ?? 400 + flower.x * 900)
    );
    seeds = Array.from({ length: scene.seeds }, () => ({
      x: random() * width,
      y: height * between(random, 0.35, 0.85),
      radius: between(random, 0.9, 2.1),
      drift: between(random, 5, 13),
      phase: random() * Math.PI * 2,
    }));
  };

  const drawSeeds = (seconds: number) => {
    const appear = Math.min(1, Math.max(0, (elapsed - 2200) / 2500));
    if (!appear) return;

    ctx.fillStyle = scene.seedColor;
    for (const { x, y, radius, drift, phase } of seeds) {
      const span = width + 40;
      const seedX = ((x + seconds * drift) % span) - 20;
      const seedY = y + Math.sin(seconds * 0.4 + phase) * 16;
      ctx.globalAlpha = appear * (0.45 + 0.35 * Math.sin(seconds * 0.7 + phase));
      ctx.beginPath();
      ctx.arc(seedX, seedY, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /** Fades in with the first plants, so the ground doesn't appear before the meadow. */
  const drawSoil = ({ color, height: share }: LayerSpec['soil']) => {
    const top = height * (1 - share);
    const soil = ctx.createLinearGradient(0, top, 0, height);
    soil.addColorStop(0, `${color}00`);
    soil.addColorStop(0.55, `${color}8c`);
    soil.addColorStop(1, color);
    ctx.globalAlpha = Math.min(1, elapsed / 1400);
    ctx.fillStyle = soil;
    ctx.fillRect(0, top, width, height - top);
    ctx.globalAlpha = 1;
  };

  const bendOf = (plant: Plant, seconds: number, now: number) => {
    const wind = isStill
      ? 0
      : windAt(plant.x, plant.phase, seconds) + breezeAt(now, plant.x, width) * GUST_BEND;
    return plant.curl + wind * plant.flex + plant.push;
  };

  const draw = (now: number) => {
    const seconds = elapsed / 1000;
    const size = sizeOfHeads();
    ctx.clearRect(0, 0, width, height);

    layers.forEach(({ spec, plants }, index) => {
      const poses: Pose[] = [];
      for (const plant of plants) {
        const growth = growthAt(plant, elapsed);
        if (growth > 0) poses.push({ plant, growth, bend: bendOf(plant, seconds, now) });
      }
      drawPlants(ctx, poses, { colors: spec.colors, stroke: spec.stroke, scale: spec.scale * size });

      drawSoil(spec.soil);
      if (index === layers.length - 2) drawSeeds(seconds);
    });

    if (scene.planted && planted.length) {
      const poses = planted.map((plant) => ({
        plant,
        growth: growthAt(plant, elapsed),
        bend: bendOf(plant, seconds, now),
      }));
      drawPlants(ctx, poses, { ...scene.planted, scale: scene.planted.scale * size });
    }
  };

  /** Plants a flower where the meadow was pressed. */
  const plantAt = (x: number, y: number) => {
    if (!scene.planted) return;
    const flower: Planted = {
      kind: pickKind(Math.random, scene.planted.mix),
      x: x / width,
      height: 1 - y / height,
      seed: Math.floor(Math.random() * 1e9),
    };
    rememberPlanted(sceneName, flower);
    planted = [...planted, growPlanted(flower, isStill ? 0 : elapsed)].slice(-plantedIn(sceneName).length);
    if (isStill) stage.redraw();
  };

  const settlePush = (step: number) => {
    for (const plants of [...layers.map((layer) => layer.plants), planted]) {
      for (const plant of plants) {
        if (plant.push || plant.pushSpeed) {
          plant.pushSpeed += (-26 * plant.push - 3.4 * plant.pushSpeed) * step;
          plant.push += plant.pushSpeed * step;
          if (Math.abs(plant.push) < 0.0004 && Math.abs(plant.pushSpeed) < 0.0004) {
            plant.push = 0;
            plant.pushSpeed = 0;
          }
        }
      }
    }
  };

  let press: { x: number; y: number; at: number } | null = null;

  const pressStart = (event: PointerEvent) => {
    const isOnControl = event.target instanceof Element && event.target.closest('a, button, input, textarea, [role="dialog"]');
    press = isOnControl || !event.isPrimary ? null : { x: event.clientX, y: event.clientY, at: event.timeStamp };
  };

  /** Not `click`: phones only send it for links and buttons. A swipe ends in `pointercancel` instead. */
  const pressEnd = (event: PointerEvent) => {
    if (!press || event.timeStamp - press.at > PRESS_MS) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > PRESS_MOVE) return;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    if (x >= 0 && x <= width && y >= 0 && y <= height) plantAt(x, y);
  };

  let pointerX: number | null = null;

  /** The pointer brushes through the plants it touches and they swing back. */
  const brush = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const speed = pointerX === null ? 0 : Math.max(-40, Math.min(40, x - pointerX));
    pointerX = x;
    if (!speed) return;

    const all = layers.map(({ spec, plants }) => ({ scale: spec.scale, plants }));
    if (scene.planted) all.push({ scale: scene.planted.scale, plants: planted });
    for (const { scale, plants } of all) {
      for (const plant of plants) {
        const distance = Math.abs(plant.x - x);
        if (distance < 110 && y > plant.base - plant.height * 1.1) {
          plant.pushSpeed += speed * 0.0045 * (1 - distance / 110) ** 2 * plant.flex * scale;
          plant.pushSpeed = Math.max(-0.9, Math.min(0.9, plant.pushSpeed));
        }
      }
    }
  };

  const stage = openStage(canvas, ctx, {
    onSize: (size) => {
      ({ width, height } = size);
      plantAll();
    },
    step: (ms) => {
      elapsed += ms;
      settlePush(Math.min(ms / 1000, MAX_SPRING_STEP_S));
    },
    draw,
    isStill,
    maxStepMs: MAX_STEP_MS,
  });
  if (!isStill) window.addEventListener('pointermove', brush, { passive: true });
  if (scene.planted) {
    window.addEventListener('pointerdown', pressStart, { passive: true });
    window.addEventListener('pointerup', pressEnd, { passive: true });
  }

  // The meadow above the footer stays from page to page, what was planted in it doesn't.
  const endVisits = onNewVisit(() => {
    if (!planted.length) return;
    planted = [];
    plantedAt.clear();
    stage.redraw();
  });

  return () => {
    endVisits();
    stage.close();
    layerSprites.forEach(dropSprites);
    if (plantedSprites) dropSprites(plantedSprites);
    window.removeEventListener('pointermove', brush);
    window.removeEventListener('pointerdown', pressStart);
    window.removeEventListener('pointerup', pressEnd);
  };
};
