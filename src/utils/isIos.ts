/** An iPhone or iPad, in whichever browser: they are all Safari underneath. */
export const isIos = () => globalThis.CSS?.supports?.('-webkit-touch-callout', 'none') ?? false;
