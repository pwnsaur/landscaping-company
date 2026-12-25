import styled from 'styled-components';

import { hover, text, transition } from '../mixins';
import { color, radius, space, z } from '../vars';

/**
 * One choice in a row of filters: `<FilterOption aria-pressed={active} onClick={…}>Apstādījumi</FilterOption>`.
 * Outlined, so it can be told from a word; the chosen one is filled in. The selected look
 * comes from `aria-pressed`, so state and accessibility can't drift apart.
 * Group several in an `<Inline role='group' aria-label='…'>` that has `lineRow` and a `<TravellingLine isFilled />`;
 * `components/projects/filterMovement` moves the fill, and the row on phones.
 */
export const FilterOption = styled.button.attrs({ type: 'button' })`
  ${text.label}
  position: relative;
  /* Above the fill that travels in behind it. */
  z-index: ${z.raised};
  flex-shrink: 0;
  min-height: 2.75rem;
  padding: ${space[2]} ${space[4]};
  border: 1px solid ${color.border.default};
  border-radius: ${radius.pill};
  color: ${color.text.link};
  white-space: nowrap;
  cursor: pointer;
  ${transition(['color', 'background-color', 'border-color', 'scale'], 'slow')}

  ${hover`
    border-color: ${color.text.link};
    background: ${color.action.ghostHover};
  `}

  &:active {
    scale: 0.97;
  }

  /* Doubled class so the selected state also wins over the hover rule. */
  &&[aria-pressed='true'] {
    border-color: ${color.action.handleHover};
    background: ${color.action.handleHover};
    color: ${color.text.strong};

    @supports (anchor-scope: --line-stop) {
      anchor-name: --line-stop;
      border-color: transparent;
      background: transparent;
    }
  }
`;

/** Small raised count after the label ("Apstādījumi ⁴"). */
export const FilterCount = styled.span`
  ${text.small}
  display: inline-block;
  translate: 0 -0.35em;
  opacity: 0.85;
  font-variant-numeric: tabular-nums;
`;
