import styled from 'styled-components';

import { hover, text, transition } from '../mixins';
import { color, radius, space } from '../vars';

/**
 * One choice in a row of filters: `<FilterOption aria-pressed={active} onClick={…}>Apstādījumi</FilterOption>`.
 * Set like the navigation: plain words, the chosen one underlined in clay. The selected look
 * comes from `aria-pressed`, so state and accessibility can't drift apart.
 * Group several in an `<Inline role='group' aria-label='…'>`.
 */
export const FilterOption = styled.button.attrs({ type: 'button' })`
  ${text.label}
  display: inline-block;
  padding: ${space[3]} 0;
  border-radius: ${radius.sm};
  color: ${color.text.muted};
  white-space: nowrap;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-decoration-color: transparent;
  text-underline-offset: 0.5em;
  ${transition(['color', 'text-decoration-color'])}

  ${hover`
    color: ${color.text.strong};
    text-decoration-color: ${color.border.strong};
  `}

  /* Doubled class so the selected state also wins over the hover rule. */
  &&[aria-pressed='true'] {
    color: ${color.text.strong};
    text-decoration-color: ${color.accent.default};
  }
`;

/** Small raised count after the label ("Apstādījumi ⁴"). */
export const FilterCount = styled.span`
  ${text.caption}
  /* Its own box, so the underline stays under the label. */
  display: inline-block;
  translate: 0 -0.35em;
  color: ${color.text.subtle};
  font-variant-numeric: tabular-nums;
`;
