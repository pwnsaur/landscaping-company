import { css, keyframes } from 'styled-components';

import { type IconName, iconSvg } from './icons';
import { tokens, type TextRole, type TextStyle, type ThemeName } from './tokens';
import { color, layout, motion, radius, themeVariables, vars } from './vars';

type CssArgs = Parameters<typeof css>;

const textRole = (role: TextRole) => {
  const style = vars.text[role];
  const { uppercase } = tokens.text[role] as TextStyle;

  return css`
    font-family: ${style.family};
    font-size: ${style.size};
    line-height: ${style.lineHeight};
    font-weight: ${style.weight};
    letter-spacing: ${style.tracking};
    ${uppercase && 'text-transform: uppercase;'}
  `;
};

/**
 * Typography roles as mixins, for styling elements that aren't `<Text>`
 * (e.g. a button label or a styled link):
 *
 *   const Label = styled.span`${text.label}`;
 */
export const text = Object.fromEntries(
  (Object.keys(tokens.text) as TextRole[]).map((role) => [role, textRole(role)])
) as Record<TextRole, ReturnType<typeof css>>;

/**
 * Re-points colour tokens for everything inside the element:
 *
 *   const Footer = styled.footer`${theme.inverse} background: ${color.gradient.deep};`;
 *
 * Text, links, buttons, borders and focus rings inside then render for a dark
 * surface on their own — no "on dark" props needed.
 */
export const theme = Object.fromEntries(
  Object.entries(themeVariables).map(([name, declarations]) => [
    name,
    css`
      ${declarations}
      color: ${color.text.primary};
    `,
  ])
) as Record<ThemeName, ReturnType<typeof css>>;

/**
 * Hover styles only on devices that can hover, so a tap on a phone doesn't
 * leave a control stuck in its hover state.
 *
 *   ${hover`background: ${color.action.ghostHover};`}
 */
export const hover = (...args: CssArgs) => css`
  @media (hover: hover) {
    &:hover:not(:disabled) {
      ${css(...args)}
    }
  }
`;

/** Shorthand for a transition on the given properties using motion tokens. */
export const transition = (
  properties: string | string[],
  duration: keyof typeof tokens.motion.duration = 'base',
  easing: keyof typeof tokens.motion.easing = 'standard'
) => css`
  transition: ${[properties]
    .flat()
    .map((property) => `${property} ${motion.duration[duration]} ${motion.easing[easing]}`)
    .join(', ')};
`;

/** Frosted glass: what passes behind is softened but keeps its colour. Use with `color.bg.glass`. */
export const frosted = css`
  backdrop-filter: blur(20px) saturate(1.3);
`;

const passBy = keyframes`
  from { translate: 0 -3.5%; }
  to { translate: 0 3.5%; }
`;

/**
 * Gives a photo depth: it drifts a little inside its frame while it crosses the screen, as if
 * seen through a window. For an image inside `MediaFrame`. CSS only; leaves `transform` free.
 */
export const throughWindow = css`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      scale: 1.075;
      animation: ${passBy} linear both;
      animation-timeline: view();
    }
  }
`;

/** Truncates text to the given number of lines with an ellipsis. */
export const lineClamp = (lines: number) => css`
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: ${lines};
  line-clamp: ${lines};
`;

/**
 * Draws an icon from the set as a CSS mask in the current text colour. For
 * pseudo-elements; in JSX use `<Icon name>`.
 *
 *   &::after { ${icon('arrowRight')} }
 */
export const icon = (name: IconName) => css`
  content: '';
  display: inline-block;
  flex-shrink: 0;
  width: 1.1em;
  height: 1.1em;
  background: currentColor;
  mask: url('data:image/svg+xml,${encodeURIComponent(iconSvg(name, 'black'))}') center / contain
    no-repeat;
`;

/** Hides content visually while keeping it available to screen readers. */
export const visuallyHidden = css`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
`;

/** Clips a full-width element to the width of `Container`, with rounded corners. */
export const clipToContainer = `inset(0 max(${layout.gutter}, (100% - ${layout.containerWide}) / 2) round ${radius.lg})`;
