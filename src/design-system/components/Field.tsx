import styled, { css } from 'styled-components';

import { media } from '../media';
import { leaf, text, transition, unfoldNow, visuallyHidden } from '../mixins';
import { color, radius, space } from '../vars';

/** Wraps label + control + hint/error. */
export const Field = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: ${space[2]};
`;

/** For screen readers. Everybody else reads the same word in the empty field, as its placeholder. */
export const FieldLabel = styled.label`
  ${visuallyHidden}
`;

/** A soft cream patch with a line to write on. The line thickens and turns green in focus, clay when something is missing. */
const controlStyles = css`
  ${text.body}
  width: 100%;
  padding: ${space[3]} ${space[10]} ${space[3]} ${space[4]};
  border: none;
  border-bottom: 1px solid ${color.border.control};
  border-radius: ${radius.md} ${radius.md} 0 0;
  background: ${color.bg.field};
  color: ${color.text.strong};
  caret-color: ${color.focus.ring};
  ${transition(['border-color', 'box-shadow'], 'fast')}

  /* The field's name: a tone firmer than a hint would be. */
  &::placeholder {
    color: ${color.text.muted};
  }

  ${media.canHover`
    &:hover {
      border-color: ${color.text.strong};
    }
  `}

  /* The thicker line replaces the global focus outline, which stays for high-contrast modes: they draw no shadows. */
  &:focus {
    outline-color: transparent;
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
  min-height: 3.25rem;
`;

/** Grows with the text where the browser can; otherwise it can be dragged taller. */
export const FieldTextarea = styled.textarea`
  ${controlStyles}
  min-height: 8.5rem;
  max-height: 24rem;
  resize: vertical;
  field-sizing: content;
`;

/** Holds a control, so a `FieldLeaf` can grow in its corner. */
export const FieldControl = styled.div`
  position: relative;
  display: grid;
`;

/** Unfolds in the corner of the field once the field is filled in well. Only a kind word: errors are told in text. */
export const FieldLeaf = styled.span.attrs({ 'aria-hidden': true })`
  ${leaf}
  ${unfoldNow}
  position: absolute;
  right: ${space[3]};
  bottom: 1.05rem;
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
  ${text.small}
  color: ${color.feedback.errorText};
`;

export const FieldHint = styled.span`
  ${text.small}
  margin-left: auto;
  color: ${color.text.subtle};
  font-variant-numeric: tabular-nums;
`;
