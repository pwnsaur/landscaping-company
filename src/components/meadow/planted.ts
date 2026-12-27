import { onNewVisit } from '@/utils/pageChange/pageReturn';

import type { PlantKind } from './plants';
import type { SceneName } from './scenes';

/** A flower the visitor planted. Where it was pressed, as shares of the canvas, so it fits any size of it. */
export type Planted = { kind: PlantKind; x: number; height: number; seed: number };

/** Flowers a visitor can plant in a scene; after that the oldest makes room. */
const MAX_PLANTED = 40;

const gardens = new Map<SceneName, Planted[]>();
onNewVisit(() => gardens.clear());

/** What the visitor planted in this scene on this page: also there in another language, gone once they leave the page. */
export const plantedIn = (scene: SceneName): readonly Planted[] => gardens.get(scene) ?? [];

export const rememberPlanted = (scene: SceneName, flower: Planted) => {
  gardens.set(scene, [...plantedIn(scene).slice(1 - MAX_PLANTED), flower]);
};
