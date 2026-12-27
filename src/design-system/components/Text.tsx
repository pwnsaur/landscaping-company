import type { ElementType } from 'react';
import styled, { css } from 'styled-components';

import { text, visuallyHidden } from '../mixins';
import type { TextRole } from '../tokens';
import { color, vars } from '../vars';

import { styleProps } from './styleProps';

export type TextTone = 'primary' | 'strong' | 'muted' | 'subtle' | 'accent' | 'link';

/** The element each role renders when `as` isn't given. */
const defaultElement: Record<TextRole, ElementType> = {
  display: 'h1',
  headline: 'h1',
  title: 'h2',
  heading: 'h2',
  subheading: 'h3',
  voice: 'p',
  lead: 'p',
  body: 'p',
  small: 'p',
  label: 'span',
  eyebrow: 'p',
};

const defaultTone: Record<TextRole, TextTone> = {
  display: 'strong',
  headline: 'strong',
  title: 'strong',
  heading: 'strong',
  subheading: 'strong',
  voice: 'strong',
  lead: 'muted',
  body: 'primary',
  small: 'muted',
  label: 'strong',
  eyebrow: 'accent',
};

export type TextProps = {
  /** Typography role. Defaults to `body`. */
  variant?: TextRole;
  /** Colour role. Defaults to the natural tone for the variant. Themes (`theme.inverse`) re-point it. */
  tone?: TextTone;
  align?: 'start' | 'center' | 'end';
  /** Limit line length to the comfortable measure for the variant (18ch for headlines, 64ch for body…). */
  measure?: boolean;
};

/**
 * All text in the app goes through `Text` (or the `text.*` mixins).
 *
 *   <Text variant='eyebrow'>Projekti</Text>
 *   <Text variant='headline' measure>Ainavas, kas kalpo ilgi</Text>
 *   <Text variant='heading' as='h3'>Galerija</Text>
 *
 * The element defaults to the semantic one for the variant (h1/h2/h3/p/span);
 * pass `as` to override.
 * It is a styled component, so `styled(Text)` and `as` both work as expected.
 */
export const Text = styled.p
  .withConfig(styleProps('variant', 'tone', 'align', 'measure'))
  // `as` (if given) wins; otherwise render the semantic element for the variant.
  .attrs<TextProps>(
    (props) =>
      ({
        as: (props as { as?: ElementType }).as ?? defaultElement[props.variant ?? 'body'],
      }) as object
  )<TextProps>`
  ${({ variant = 'body' }) => text[variant]}
  color: ${({ variant = 'body', tone }) => color.text[tone ?? defaultTone[variant]]};
  ${({ align }) =>
    align &&
    css`
      text-align: ${align};
    `}
  ${({ measure, align, variant = 'body' }) =>
    measure &&
    css`
      max-width: ${vars.text[variant].measure};
      ${align === 'center' &&
      css`
        margin-inline: auto;
      `}
    `}
`;

/** For screen readers only. Give it the element the place needs with `as`. */
export const VisuallyHidden = styled.span`
  ${visuallyHidden}
`;
