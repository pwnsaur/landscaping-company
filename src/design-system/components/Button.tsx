import styled, { css } from 'styled-components';

import { Link } from '@/i18n/navigation';

import { hover, icon, text, transition } from '../mixins';
import { color, radius, shadow, space } from '../vars';

import { styleProps } from './styleProps';

export type ButtonVariant = 'invite' | 'primary' | 'secondary';
export type ButtonSize = 'sm' | 'md';

export type ButtonProps = {
  /**
   * `invite`: getting in touch, and nothing else. `primary`: filled, any other main action.
   * `secondary`: outlined, beside one of them. They adapt to dark themes.
   */
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variants: Record<ButtonVariant, ReturnType<typeof css>> = {
  invite: css`
    background: ${color.action.invite};
    border-color: ${color.action.invite};
    color: ${color.action.onInvite};
    box-shadow: ${shadow.sm};

    ${hover`
      background: ${color.action.inviteHover};
      border-color: ${color.action.inviteHover};
      box-shadow: ${shadow.md};
      transform: translateY(-1px);
    `}
  `,
  primary: css`
    background: ${color.action.primary};
    border-color: ${color.action.primary};
    color: ${color.action.onPrimary};

    ${hover`
      background: ${color.action.primaryHover};
      border-color: ${color.action.primaryHover};
      box-shadow: ${shadow.lift};
      transform: translateY(-1px);
    `}
  `,
  secondary: css`
    background: transparent;
    border-color: ${color.border.strong};
    color: ${color.text.link};

    ${hover`
      background: ${color.action.ghostHover};
      border-color: ${color.text.link};
    `}
  `,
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

/** Shared recipe for every button-shaped control. */
export const buttonStyles = css<ButtonProps>`
  ${text.label}
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${space[2]};
  border: 1px solid;
  border-radius: ${radius.pill};
  white-space: nowrap;
  cursor: pointer;
  ${transition(['background-color', 'border-color', 'color', 'box-shadow', 'transform', 'scale'])}
  ${({ size = 'md' }) => sizes[size]}
  ${({ variant = 'primary' }) => variants[variant]}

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

const buttonProps = styleProps('variant', 'size');

/**
 * Navigation that looks like a button: `<ButtonLink href='/contacts'>Sazināties</ButtonLink>`.
 * Props: `variant` (invite | primary | secondary), `size` (sm | md).
 */
export const ButtonLink = styled(Link).withConfig(buttonProps)<ButtonProps>`
  ${buttonStyles}
`;

/** A real `<button>`, same props as `ButtonLink`. */
export const Button = styled.button.withConfig(buttonProps)<ButtonProps>`
  ${buttonStyles}
`;

export type TextLinkProps = {
  /** Arrow after (`forward`, default) or before (`back`) the label. */
  arrow?: 'forward' | 'back' | 'none';
};

/**
 * Quiet, underlined link with a direction arrow. Use for secondary navigation
 * next to a button, "see all" links and back links.
 */
export const TextLink = styled(Link).withConfig(styleProps('arrow'))<TextLinkProps>`
  ${text.label}
  display: inline-flex;
  align-items: center;
  gap: ${space[2]};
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

  ${({ arrow = 'forward' }) =>
    arrow === 'forward' &&
    css`
      &::after {
        ${icon('arrowRight')}
      }
    `}

  ${({ arrow }) =>
    arrow === 'back' &&
    css`
      text-decoration-color: transparent;

      &::before {
        ${icon('arrowLeft')}
      }
    `}

  /* The arrow takes a step; nothing beside the link moves. */
  ${({ arrow = 'forward' }) => hover`
    text-decoration-color: ${color.accent.default};

    &::before,
    &::after {
      translate: ${arrow === 'back' ? '-0.25em' : '0.25em'} 0;
    }
  `}
`;
