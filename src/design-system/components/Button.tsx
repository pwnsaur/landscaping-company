import styled, { css } from 'styled-components';

import { Link } from '@/i18n/navigation';

import { easyToHit, hover, icon, text, transition } from '../mixins';
import { color, radius, shadow, space } from '../vars';

import { styleProps } from './styleProps';

export type ButtonSize = 'sm' | 'md';

export type ButtonProps = {
  size?: ButtonSize;
};

const sizes: Record<ButtonSize, ReturnType<typeof css>> = {
  sm: css`
    min-height: 2.5rem;
    padding: ${space[2]} ${space[4]};
  `,
  md: css`
    min-height: 3rem;
    padding: ${space[3]} ${space[6]};
  `,
};

/** The filled button, for the one thing a part of the page suggests. An outline alone is a choice (`FilterOption`). */
const buttonStyles = css<ButtonProps>`
  ${text.label}
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${space[2]};
  border: 1px solid ${color.action.primary};
  border-radius: ${radius.pill};
  background: ${color.action.primary};
  color: ${color.action.onPrimary};
  white-space: nowrap;
  cursor: pointer;
  ${transition(['background-color', 'border-color', 'color', 'box-shadow', 'transform', 'scale'])}
  ${({ size = 'md' }) => sizes[size]}

  ${hover`
    background: ${color.action.primaryHover};
    border-color: ${color.action.primaryHover};
    box-shadow: ${shadow.lift};
    transform: translateY(-1px);
  `}

  &:active:not(:disabled) {
    transform: translateY(0);
    /* Gives a little under the finger. */
    scale: 0.97;
    box-shadow: none;
  }

  &:disabled {
    cursor: not-allowed;
    background: ${color.action.selected};
    border-color: ${color.border.default};
    color: ${color.text.subtle};
  }
`;

const buttonProps = styleProps('size');

/**
 * Navigation that looks like a button: `<ButtonLink href='/contacts'>Sazināties</ButtonLink>`.
 * Props: `size` (sm | md).
 */
export const ButtonLink = styled(Link).withConfig(buttonProps)<ButtonProps>`
  ${buttonStyles}
`;

/** A real `<button>`, same props as `ButtonLink`. */
export const Button = styled.button.withConfig(buttonProps)<ButtonProps>`
  ${buttonStyles}
`;

const OUTSIDE = { target: '_blank', rel: 'noreferrer' } as const;

/** Where the arrow goes when somebody comes closer: a step on its way. */
const ARROW_STEP = { forward: '0.25em 0', back: '-0.25em 0', out: '0.15em -0.15em', none: 'none' } as const;

type Arrow = keyof typeof ARROW_STEP;

const arrowMark: Record<Arrow, ReturnType<typeof css> | undefined> = {
  forward: css`
    &::after {
      ${icon('arrowRight')}
    }
  `,
  back: css`
    text-decoration-color: transparent;

    &::before {
      ${icon('arrowLeft')}
    }
  `,
  out: css`
    &::after {
      ${icon('arrowOut')}
      /* Its drawing starts further in than that of the other arrows. */
      margin-left: -0.25em;
      color: ${color.text.subtle};
    }
  `,
  none: undefined,
};

const textLinkStyles = (arrow: Arrow) => css`
  ${text.label}
  display: inline-flex;
  align-items: center;
  gap: ${space[2]};
  ${easyToHit}
  color: ${color.text.link};
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.3em;
  text-decoration-color: ${color.border.strong};
  border-radius: ${radius.sm};
  ${transition(['text-decoration-color', 'color'])}

  &::before,
  &::after {
    ${transition('translate', 'slow', 'out')}
  }

  ${arrowMark[arrow]}

  /* The arrow takes a step; nothing beside the link moves. */
  ${hover`
    text-decoration-color: ${color.accent.default};

    &::before,
    &::after {
      translate: ${ARROW_STEP[arrow]};
    }
  `}
`;

export type TextLinkProps = {
  /**
   * Arrow after (`forward`, default) or before (`back`) the label. `out` leads to another site and
   * opens it in a tab of its own, so the sign and what happens can't drift apart.
   */
  arrow?: Arrow;
};

/**
 * Quiet, underlined link with a direction arrow. Use for secondary navigation
 * next to a button, "see all" links and back links.
 */
export const TextLink = styled(Link)
  .withConfig(styleProps('arrow'))
  .attrs<TextLinkProps>(({ arrow }) => (arrow === 'out' ? OUTSIDE : {}))`
  ${({ arrow = 'forward' }) => textLinkStyles(arrow)}
`;

/** The same quiet words for something that happens on this page. No arrow: they lead nowhere. */
export const TextButton = styled.button.attrs({ type: 'button' })`
  ${textLinkStyles('none')}
`;
