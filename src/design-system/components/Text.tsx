import type { ElementType } from 'react';
import styled, { css } from 'styled-components';

import { text } from '../mixins';
import type { TextRole } from '../tokens';
import { color, layout } from '../vars';

export type TextTone =
  | 'primary'
  | 'strong'
  | 'muted'
  | 'subtle'
  | 'accent'
  | 'link'
  | 'inverse'
  | 'inverseMuted'
  | 'inherit';

const toneColor: Record<TextTone, string> = {
  primary: color.text.primary,
  strong: color.text.strong,
  muted: color.text.muted,
  subtle: color.text.subtle,
  accent: color.text.accent,
  link: color.text.link,
  inverse: color.text.inverse,
  inverseMuted: color.text.inverseMuted,
  inherit: 'inherit',
};

/** The element each role renders when `as` isn't given. */
const defaultElement: Record<TextRole, ElementType> = {
  display: 'h1',
  headline: 'h1',
  title: 'h2',
  heading: 'h2',
  subheading: 'h3',
  lead: 'p',
  prose: 'p',
  body: 'p',
  small: 'p',
  label: 'span',
  eyebrow: 'p',
  caption: 'span',
};

const defaultTone: Record<TextRole, TextTone> = {
  display: 'strong',
  headline: 'strong',
  title: 'strong',
  heading: 'strong',
  subheading: 'strong',
  lead: 'muted',
  prose: 'primary',
  body: 'primary',
  small: 'muted',
  label: 'strong',
  eyebrow: 'accent',
  caption: 'subtle',
};

export type TextProps = {
  /** Typography role. Defaults to `body`. */
  variant?: TextRole;
  /** Colour role. Defaults to the natural tone for the variant. */
  tone?: TextTone;
  align?: 'start' | 'center' | 'end';
  /** Limit line length to a comfortable reading measure. */
  measure?: boolean;
};

const textProps = new Set(['variant', 'tone', 'align', 'measure']);

/**
 * All text in the app goes through `Text` (or the `text.*` mixins).
 *
 *   <Text variant='eyebrow'>Projekti</Text>
 *   <Text variant='headline'>Ainavas, kas kalpo ilgi</Text>
 *   <Text variant='heading' as='h3'>Galerija</Text>
 *   <Text variant='lead' measure>…</Text>
 *
 * The element defaults to the semantic one for the variant (h1/h2/h3/p/span);
 * pass `as` to override.
 * It is a styled component, so `styled(Text)` and `as` both work as expected.
 */
export const Text = styled.p
  .withConfig({ shouldForwardProp: (prop) => !textProps.has(prop) })
  // `as` (if given) wins; otherwise render the semantic element for the variant.
  .attrs<TextProps>(
    (props) =>
      ({
        as: (props as { as?: ElementType }).as ?? defaultElement[props.variant ?? 'body'],
      }) as object
  )<TextProps>`
  ${({ variant = 'body' }) => text[variant]}
  color: ${({ variant = 'body', tone }) => toneColor[tone ?? defaultTone[variant]]};
  ${({ align }) =>
    align &&
    css`
      text-align: ${align};
    `}
  ${({ measure, align }) =>
    measure &&
    css`
      max-width: ${layout.measure};
      ${align === 'center' &&
      css`
        margin-inline: auto;
      `}
    `}
`;
