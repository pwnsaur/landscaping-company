import Link from 'next/link';
import styled, { css } from 'styled-components';

import { focusRing, text, transition } from '../mixins';
import { color, radius, shadow, space } from '../vars';

export type ButtonVariant = 'primary' | 'secondary' | 'inverse' | 'light';
export type ButtonSize = 'sm' | 'md';

type ButtonStyleProps = {
  $variant?: ButtonVariant;
  $size?: ButtonSize;
  $fullWidth?: boolean;
};

const variants: Record<ButtonVariant, ReturnType<typeof css>> = {
  /** Main call to action on light backgrounds. One per view. */
  primary: css`
    background: ${color.action.primary};
    border-color: ${color.action.primary};
    color: ${color.action.onPrimary};

    &:hover:not(:disabled) {
      background: ${color.action.primaryHover};
      border-color: ${color.action.primaryHover};
      box-shadow: ${shadow.lift};
      transform: translateY(-1px);
    }
  `,
  /** Secondary action on light backgrounds. */
  secondary: css`
    background: transparent;
    border-color: ${color.border.default};
    color: ${color.action.primary};

    &:hover:not(:disabled) {
      background: ${color.action.ghostHover};
      border-color: ${color.action.primary};
    }
  `,
  /** Outline action on dark backgrounds. */
  inverse: css`
    background: transparent;
    border-color: ${color.border.inverseStrong};
    color: ${color.text.inverse};

    &:hover:not(:disabled) {
      background: ${color.action.onPrimary};
      color: ${color.action.primaryHover};
    }
  `,
  /** Primary action on dark backgrounds and photography. */
  light: css`
    background: ${color.bg.surface};
    border-color: ${color.bg.surface};
    color: ${color.action.primaryHover};

    &:hover:not(:disabled) {
      background: ${color.bg.canvas};
      box-shadow: ${shadow.md};
      transform: translateY(-1px);
    }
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
export const buttonStyles = css<ButtonStyleProps>`
  ${text.label}
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${space[2]};
  width: ${({ $fullWidth }) => ($fullWidth ? '100%' : 'auto')};
  border: 1px solid;
  border-radius: ${radius.pill};
  white-space: nowrap;
  cursor: pointer;
  ${transition(['background-color', 'border-color', 'color', 'box-shadow', 'transform'])}
  ${({ $size = 'md' }) => sizes[$size]}
  ${({ $variant = 'primary' }) => variants[$variant]}
  ${focusRing}

  &:disabled {
    cursor: not-allowed;
    background: ${color.action.selected};
    border-color: ${color.border.default};
    color: ${color.text.subtle};
    transform: none;
    box-shadow: none;
  }
`;

/**
 * Navigation that looks like a button: `<ButtonLink href='/contacts'>Sazināties</ButtonLink>`.
 * Props: `$variant` (primary | secondary | inverse | light), `$size` (sm | md), `$fullWidth`.
 */
export const ButtonLink = styled(Link)<ButtonStyleProps>`
  ${buttonStyles}
`;

/** A real `<button>`, same props as `ButtonLink`. */
export const Button = styled.button<ButtonStyleProps>`
  ${buttonStyles}
`;

type TextLinkProps = {
  /** `inverse` for dark backgrounds. */
  $tone?: 'default' | 'inverse';
  /** Arrow shown after (`forward`) or before (`back`) the label. */
  $arrow?: 'forward' | 'back' | 'none';
};

/**
 * Quiet, underlined link with a direction arrow. Use for secondary navigation
 * next to a button, "see all" links and back links.
 */
export const TextLink = styled(Link)<TextLinkProps>`
  ${text.label}
  display: inline-flex;
  align-items: center;
  gap: ${space[2]};
  color: ${({ $tone }) => ($tone === 'inverse' ? color.text.inverse : color.text.link)};
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.3em;
  text-decoration-color: ${({ $tone }) =>
    $tone === 'inverse' ? color.border.inverseStrong : color.border.strong};
  border-radius: ${radius.sm};
  ${transition(['text-decoration-color', 'gap', 'color'])}
  ${focusRing}

  ${({ $arrow = 'forward' }) =>
    $arrow === 'forward' &&
    css`
      &::after {
        content: '→';
        display: inline-block;
        text-decoration: none;
      }
    `}

  ${({ $arrow }) =>
    $arrow === 'back' &&
    css`
      text-decoration-color: transparent;

      &::before {
        content: '←';
        display: inline-block;
        text-decoration: none;
      }
    `}

  &:hover {
    gap: ${space[3]};
    text-decoration-color: currentColor;
  }
`;
