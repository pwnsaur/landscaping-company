/** The jobs we have a drawing of. */
export type Craft = 'design' | 'paving' | 'bed' | 'lawn' | 'pruning';

/** By the address of the service in Contentful. */
const CRAFTS: Record<string, Craft> = {
  'ainavu-projektesana': 'design',
  'teritorijas-labiekartosana': 'paving',
  'apstadijumu-ierikosana': 'bed',
  'zaliena-ierikosana': 'lawn',
  'darza-kopsana': 'pruning',
};

/** A new service gets the planted bed until it has a drawing of its own. */
export const craftFor = (slug: string): Craft => CRAFTS[slug] ?? 'bed';

/** How far each drawing reaches up and down from its middle, in halves of its width. */
export const REACH: Record<Craft, { up: number; down: number }> = {
  design: { up: 0.78, down: 0.78 },
  paving: { up: 0.62, down: 0.82 },
  bed: { up: 0.84, down: 0.84 },
  lawn: { up: 0.34, down: 0.7 },
  pruning: { up: 0.8, down: 0.78 },
};
