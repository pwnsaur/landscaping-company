import styled from 'styled-components';

import { theme } from '@/styles/theme';

export const FieldStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${theme.spacing.xxs};
`;

export const FieldLabel = styled.label`
  font-size: 0.9rem;
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.semantic.text.strong};
`;

export const FieldMetaRow = styled.div`
  min-height: 1.15rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${theme.spacing.xs};
`;

export const FieldErrorText = styled.p`
  margin: 0;
  font-size: ${theme.typography.meta};
  color: ${theme.colors.errorText};
`;

export const FieldCounterText = styled.span`
  margin-left: auto;
  font-size: ${theme.typography.meta};
  color: ${theme.semantic.text.subtle};
`;

export const FieldInput = styled.input`
  width: 100%;
  min-height: 2.9rem;
  padding: 0.75rem;
  border: 1px solid ${theme.semantic.border.subtle};
  border-radius: ${theme.radii.md};
  background: ${theme.colors.surfaceElevated};
  font-size: ${theme.fontSizes.normal};
  line-height: 1.4;
  outline: none;
  transition:
    border-color ${theme.motion.fast} ${theme.motion.easing},
    box-shadow ${theme.motion.fast} ${theme.motion.easing};

  &:focus {
    border-color: ${theme.colors.darkGreen};
    box-shadow: 0 0 0 3px ${theme.semantic.interactive.focusRing};
  }

  &[aria-invalid='true'] {
    border-color: ${theme.colors.error};
    box-shadow: 0 0 0 3px rgba(142, 32, 32, 0.16);
  }

  ::placeholder {
    color: ${theme.semantic.text.muted};
  }
`;

export const FieldTextarea = styled.textarea`
  width: 100%;
  min-height: 11rem;
  padding: 0.75rem;
  border: 1px solid ${theme.semantic.border.subtle};
  border-radius: ${theme.radii.md};
  background: ${theme.colors.surfaceElevated};
  font-size: ${theme.fontSizes.normal};
  line-height: 1.55;
  resize: none;
  outline: none;
  transition:
    border-color ${theme.motion.fast} ${theme.motion.easing},
    box-shadow ${theme.motion.fast} ${theme.motion.easing};

  &:focus {
    border-color: ${theme.colors.darkGreen};
    box-shadow: 0 0 0 3px ${theme.semantic.interactive.focusRing};
  }

  &[aria-invalid='true'] {
    border-color: ${theme.colors.error};
    box-shadow: 0 0 0 3px rgba(142, 32, 32, 0.16);
  }

  ::placeholder {
    color: ${theme.semantic.text.muted};
  }
`;

export const PrimaryButton = styled.button`
  padding: 0.8rem 1.75rem;
  min-width: 8.5rem;
  letter-spacing: 0.01em;
  background-color: ${theme.colors.darkGreen};
  color: ${theme.semantic.text.onAccent};
  border: 1px solid ${theme.colors.darkGreen};
  border-radius: ${theme.radii.full};
  font-size: ${theme.fontSizes.normal};
  font-weight: ${theme.fontWeights.bold};
  transition:
    background-color ${theme.motion.normal} ${theme.motion.easing},
    color ${theme.motion.normal} ${theme.motion.easing},
    transform ${theme.motion.normal} ${theme.motion.easing};
  cursor: pointer;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    background-color: ${theme.palette.pine700};
    box-shadow: ${theme.shadows.softLift};
  }

  &:focus-visible {
    outline: 2px solid ${theme.colors.darkGreen};
    outline-offset: 2px;
  }

  &:disabled {
    transform: none;
    background-color: ${theme.semantic.interactive.disabled};
    border-color: ${theme.semantic.interactive.disabledBorder};
    color: ${theme.colors.grey};
    cursor: not-allowed;
  }
`;
