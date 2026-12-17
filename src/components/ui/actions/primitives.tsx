import Link from 'next/link';
import styled, { css } from 'styled-components';

import { theme } from '@/styles/theme';

type ActionVariant = 'primary' | 'outline' | 'inverse' | 'light';
type ActionSize = 'sm' | 'md';

export const ActionLink = styled(Link)<{
  $variant?: ActionVariant;
  $size?: ActionSize;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-weight: ${theme.fontWeights.bold};
  border: 1px solid;
  border-radius: ${theme.radii.full};
  transition:
    transform ${theme.motion.normal} ${theme.motion.easing},
    box-shadow ${theme.motion.normal} ${theme.motion.easing},
    background-color ${theme.motion.normal} ${theme.motion.easing},
    color ${theme.motion.normal} ${theme.motion.easing},
    border-color ${theme.motion.normal} ${theme.motion.easing};

  ${({ $size = 'md' }) =>
    $size === 'sm'
      ? css`
          padding: 0.6rem 1.1rem;
          font-size: 0.9rem;
          letter-spacing: 0.01em;
        `
      : css`
          padding: 0.8rem 1.5rem;
          font-size: 0.98rem;
          letter-spacing: 0.01em;
        `}

  ${({ $variant = 'outline' }) => {
    if ($variant === 'primary') {
      return css`
        background: ${theme.colors.darkGreen};
        border-color: ${theme.colors.darkGreen};
        color: ${theme.semantic.text.onAccent};

        &:hover {
          background: ${theme.palette.pine700};
          border-color: ${theme.palette.pine700};
          transform: translateY(-1px);
          box-shadow: ${theme.shadows.softLift};
        }
      `;
    }

    if ($variant === 'light') {
      return css`
        background: ${theme.colors.white};
        border-color: ${theme.colors.white};
        color: ${theme.palette.pine700};

        &:hover {
          background: ${theme.palette.linen100};
          transform: translateY(-1px);
          box-shadow: ${theme.shadows.medium};
        }
      `;
    }

    if ($variant === 'inverse') {
      return css`
        background: transparent;
        border-color: ${theme.colors.lineOnDarkStrong};
        color: ${theme.colors.white};

        &:hover {
          background: ${theme.colors.white};
          color: ${theme.colors.darkGreen};
        }
      `;
    }

    return css`
      background: transparent;
      border-color: ${theme.semantic.border.accent};
      color: ${theme.colors.darkGreen};

      &:hover {
        background: ${theme.semantic.interactive.ghost};
        border-color: ${theme.colors.darkGreen};
      }
    `;
  }}

  &:focus-visible {
    outline: 2px solid ${theme.colors.darkGreen};
    outline-offset: 2px;
  }
`;

export const TextLink = styled(Link)<{ $inverse?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-weight: ${theme.fontWeights.bold};
  font-size: 0.95rem;
  color: ${({ $inverse }) => ($inverse ? theme.colors.white : theme.colors.darkGreen)};
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.3em;
  text-decoration-color: ${({ $inverse }) =>
    $inverse ? theme.colors.lineOnDarkStrong : theme.colors.lineAccent};
  transition:
    text-decoration-color ${theme.motion.normal} ${theme.motion.easing},
    gap ${theme.motion.normal} ${theme.motion.easing};

  &::after {
    content: '→';
    display: inline-block;
    text-decoration: none;
  }

  &:hover {
    gap: 0.7rem;
    text-decoration-color: currentColor;
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 3px;
    border-radius: 2px;
  }
`;
