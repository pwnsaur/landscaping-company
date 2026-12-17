import styled, { css } from 'styled-components';

import { media } from '../media';
import { text, transition } from '../mixins';
import { color, radius, space } from '../vars';

/** Wraps label + control + hint/error. */
export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${space[2]};
`;

export const FieldLabel = styled.label`
  ${text.label}
  color: ${color.text.strong};
`;

const controlStyles = css`
  ${text.body}
  width: 100%;
  padding: ${space[3]} ${space[4]};
  border: 1px solid ${color.border.subtle};
  border-radius: ${radius.md};
  background: ${color.bg.surface};
  color: ${color.text.strong};
  ${transition(['border-color', 'box-shadow'], 'fast')}

  &::placeholder {
    color: ${color.text.subtle};
  }

  ${media.canHover`
    &:hover {
      border-color: ${color.border.default};
    }
  `}

  /* The halo replaces the global focus outline. */
  &:focus {
    outline: none;
    border-color: ${color.focus.ring};
    box-shadow: 0 0 0 3px ${color.focus.halo};
  }

  &[aria-invalid='true'] {
    border-color: ${color.feedback.error};
    box-shadow: 0 0 0 3px ${color.feedback.errorHalo};
  }
`;

export const FieldInput = styled.input`
  ${controlStyles}
  min-height: 3rem;
`;

export const FieldTextarea = styled.textarea`
  ${controlStyles}
  min-height: 11rem;
  resize: vertical;
`;

/** Row under a control: error on the left, counter/hint on the right. */
export const FieldMeta = styled.div`
  min-height: 1.15rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[2]};
`;

export const FieldError = styled.p`
  ${text.caption}
  color: ${color.feedback.errorText};
`;

export const FieldHint = styled.span`
  ${text.caption}
  margin-left: auto;
  color: ${color.text.subtle};
  font-variant-numeric: tabular-nums;
`;
