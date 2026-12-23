import styled, { css } from 'styled-components';

import { media } from '../media';
import { leaf, text, transition, unfoldNow } from '../mixins';
import { color, space } from '../vars';

/** Wraps label + control + hint/error. */
export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${space[1]};
`;

export const FieldLabel = styled.label`
  ${text.label}
  color: ${color.text.strong};
`;

/** A ruled line to write on. The line thickens and turns green in focus, red with an error. */
const controlStyles = css`
  ${text.prose}
  width: 100%;
  padding: ${space[2]} ${space[7]} ${space[3]} 0;
  border: none;
  border-bottom: 1px solid ${color.border.control};
  border-radius: 0;
  background: transparent;
  color: ${color.text.strong};
  caret-color: ${color.focus.ring};
  ${transition(['border-color', 'box-shadow'], 'fast')}

  &::placeholder {
    color: ${color.text.subtle};
  }

  ${media.canHover`
    &:hover {
      border-color: ${color.text.strong};
    }
  `}

  /* The thicker line replaces the global focus outline. */
  &:focus {
    outline: none;
    border-color: ${color.focus.ring};
    box-shadow: 0 1px 0 ${color.focus.ring};
  }

  &[aria-invalid='true'] {
    border-color: ${color.feedback.error};
    box-shadow: 0 1px 0 ${color.feedback.error};
  }

  /* Keeps the browser's autofill colour off the paper. */
  &:autofill {
    -webkit-text-fill-color: ${color.text.strong};
    transition: background-color 0s 600000s;
  }
`;

export const FieldInput = styled.input`
  ${controlStyles}
  min-height: 3rem;
`;

/** Grows with the text where the browser can; otherwise it can be dragged taller. */
export const FieldTextarea = styled.textarea`
  ${controlStyles}
  min-height: 8.5rem;
  max-height: 24rem;
  resize: vertical;
  field-sizing: content;
`;

/** Holds a control, so a `FieldLeaf` can stand on its line. */
export const FieldControl = styled.div`
  position: relative;
  display: grid;
`;

/** Unfolds at the end of the line once the field is filled in well. Only a kind word: errors are told in text. */
export const FieldLeaf = styled.span.attrs({ 'aria-hidden': true })`
  ${leaf}
  ${unfoldNow}
  position: absolute;
  right: 0;
  bottom: 0;
  width: 1.15rem;
  height: 1.15rem;
  pointer-events: none;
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
