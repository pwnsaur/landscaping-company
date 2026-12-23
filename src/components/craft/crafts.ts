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
