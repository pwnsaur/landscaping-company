import styled from 'styled-components';

import { drawnLine, hover, lineStop, text } from '../mixins';
import { color, radius, space } from '../vars';

/**
 * One choice in a row of filters: `<FilterOption aria-pressed={active} onClick={…}>Apstādījumi</FilterOption>`.
 * Set like the navigation: plain words, with a clay line drawn under the chosen one. The selected look
 * comes from `aria-pressed`, so state and accessibility can't drift apart.
 * Group several in an `<Inline role='group' aria-label='…'>` that has `lineRow`, `--line-y: ${space[2]}` and a `<TravellingLine />`.
 */
export const FilterOption = styled.button.attrs({ type: 'button' })`
  ${text.label}
  display: inline-block;
  padding: ${space[2]} 0;
  border-radius: ${radius.sm};
  color: ${color.text.link};
  white-space: nowrap;
  ${drawnLine}

  ${hover`
    color: ${color.text.strong};
  `}

  /* Doubled class so the selected state also wins over the hover rule. */
  &&[aria-pressed='true'] {
    color: ${color.text.strong};
    ${lineStop}
  }
`;

/** Small raised count after the label ("Apstādījumi ⁴"). */
export const FilterCount = styled.span`
  ${text.caption}
  display: inline-block;
  translate: 0 -0.35em;
  color: ${color.text.subtle};
  font-variant-numeric: tabular-nums;
`;
