import { themes, tokens, type TextStyle, type ThemeName } from './tokens';

/**
 * Turns the token tree into CSS custom properties.
 *
 *   tokens.color.text.muted  →  --color-text-muted
 *   vars.color.text.muted    →  'var(--color-text-muted)'
 *
 * `cssVariables` (declared on :root by GlobalStyles), `themeVariables` and `vars`
 * are generated from the same tree, so they can never drift apart.
 */

type TokenTree = { readonly [key: string]: string | TokenTree };

export type VarTree<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : VarTree<T[K]>;
};

const toKebab = (value: string) =>
  value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const varName = (path: string[]) => `--${path.map(toKebab).join('-')}`;

const buildVars = <T extends TokenTree>(tree: T, path: string[] = []): VarTree<T> =>
  Object.fromEntries(
    Object.entries(tree).map(([key, value]) => [
      key,
      typeof value === 'string'
        ? `var(${varName([...path, key])})`
        : buildVars(value, [...path, key]),
    ])
  ) as VarTree<T>;

const buildDeclarations = (tree: TokenTree, path: string[] = []): string[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [`${varName([...path, key])}: ${value};`]
      : buildDeclarations(value, [...path, key])
  );

type ResolvedText = {
  family: string;
  size: string;
  lineHeight: string;
  weight: string;
  tracking: string;
  measure: string;
};

// Typography roles reference families/weights by name; resolve them to values.
const resolvedText = Object.fromEntries(
  (Object.entries(tokens.text) as [string, TextStyle][]).map(([role, style]) => [
    role,
    {
      family: tokens.font[style.family],
      size: style.size,
      lineHeight: style.lineHeight,
      weight: tokens.fontWeight[style.weight],
      tracking: style.tracking,
      measure: style.measure,
    },
  ])
) as { [K in keyof typeof tokens.text]: ResolvedText };

const cssTokens = { ...tokens, text: resolvedText };

export const vars = buildVars(cssTokens);

export const cssVariables = buildDeclarations(cssTokens).join('\n');

/** Colour overrides for each theme, as declarations to put on the themed element. */
export const themeVariables = Object.fromEntries(
  Object.entries(themes).map(([name, colors]) => [
    name,
    buildDeclarations(colors, ['color']).join('\n'),
  ])
) as Record<ThemeName, string>;

/** Semantic colour roles, as CSS variable references. */
export const color = vars.color;
/** Spacing scale steps for the inside of one element (padding, insets): `space[4]` = 1rem. */
export const space = vars.space;
/** The room between things, by how much they have to do with each other: `distance.close`. */
export const distance = vars.distance;
/** Page-level rhythm and container widths. */
export const layout = vars.layout;
export const radius = vars.radius;
export const shadow = vars.shadow;
export const motion = vars.motion;
export const z = vars.z;
export const font = vars.font;
export const fontWeight = vars.fontWeight;
