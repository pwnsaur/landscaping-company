import { css } from 'styled-components';

import { tokens, type TextRole } from './tokens';
import { color, motion, vars } from './vars';

const textRole = (role: TextRole) => {
  const style = vars.text[role];

  return css`
    font-family: ${style.family};
    font-size: ${style.size};
    line-height: ${style.lineHeight};
    font-weight: ${style.weight};
    letter-spacing: ${style.tracking};
    ${role === 'eyebrow' &&
    css`
      text-transform: uppercase;
    `}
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

/** Consistent keyboard focus indicator. */
export const focusRing = css`
  &:focus-visible {
    outline: 2px solid ${color.focus.ring};
    outline-offset: 3px;
  }
`;

/** Shorthand for a transition on the given properties using motion tokens. */
export const transition = (
  properties: string[],
  duration: keyof typeof tokens.motion.duration = 'base',
  easing: keyof typeof tokens.motion.easing = 'standard'
) => css`
  transition: ${properties
    .map((property) => `${property} ${motion.duration[duration]} ${motion.easing[easing]}`)
    .join(', ')};
`;

/** Hides content visually while keeping it available to screen readers. */
export const visuallyHidden = css`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;
