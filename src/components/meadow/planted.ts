import type { PlantKind } from './plants';
import type { SceneName } from './scenes';

/** A flower the visitor planted. Where it was pressed, as shares of the canvas, so it fits any size of it. */
export type Planted = { kind: PlantKind; x: number; height: number; seed: number };

/** Flowers a visitor can plant in a scene; after that the oldest makes room. */
const MAX_PLANTED = 40;

const gardens = new Map<SceneName, Planted[]>();

/** What the visitor planted in this scene: still there when they come back to it, until they leave the site. */
export const plantedIn = (scene: SceneName): readonly Planted[] => gardens.get(scene) ?? [];

export const rememberPlanted = (scene: SceneName, flower: Planted) => {
  gardens.set(scene, [...plantedIn(scene).slice(1 - MAX_PLANTED), flower]);
};
