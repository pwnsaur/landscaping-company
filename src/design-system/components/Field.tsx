import styled, { css } from 'styled-components';

import { media } from '../media';
import { leaf, text, transition, unfoldNow } from '../mixins';
import { color, radius, space } from '../vars';

/** Wraps a control and the row under it. */
export const Field = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: ${space[1]};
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

/** Row under a control: its name or an error on the left, counter/hint on the right. One line of it is always kept free, so nothing moves. */
export const FieldMeta = styled.div`
  position: relative;
  min-height: 1.3125rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[2]};
`;

/**
 * The field's name, first in its `FieldMeta`. An empty field says it itself, as its placeholder; as
 * soon as something is written there, the name stands under the line, like the label beside a plant.
 * An error, which names the field too, takes its place.
 */
export const FieldLabel = styled.label`
  position: absolute;
  top: 0;
  left: 0;
  ${text.small}
  color: ${color.text.subtle};
  opacity: 0;
  pointer-events: none;
  ${transition('opacity')}

  ${Field}:has(:is(input, textarea):is(:not(:placeholder-shown), :autofill):not([aria-invalid='true'])) & {
    opacity: 1;
  }

  /* Only for the eye: screen readers hear "required" from the field itself. */
  ${Field}:has(:required) &::after {
    content: '\\00a0*';
    content: '\\00a0*' / '';
  }
`;

/** What stands in an empty field: its name, with an asterisk when it has to be filled in. */
export const fieldPlaceholder = (name: string, isRequired = false) => (isRequired ? `${name}\u00a0*` : name);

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
