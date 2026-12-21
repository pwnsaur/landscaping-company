import styled from 'styled-components';

import { hover, text, transition } from '../mixins';
import { color, radius, space } from '../vars';

/**
 * Toggle pill for filters: `<Chip aria-pressed={active} onClick={…}>Apstādījumi</Chip>`.
 * The selected look comes from `aria-pressed`, so state and accessibility can't drift apart.
 * Group several in an `<Inline role='group' aria-label='…'>`.
 */
export const Chip = styled.button.attrs({ type: 'button' })`
  ${text.label}
  display: inline-flex;
  align-items: center;
  gap: ${space[2]};
  min-height: 2.5rem;
  padding: ${space[2]} ${space[3]};
  border: 1px solid ${color.border.default};
  border-radius: ${radius.pill};
  background: transparent;
  color: ${color.text.strong};
  cursor: pointer;
  white-space: nowrap;
  ${transition(['background-color', 'border-color', 'color'])}

  ${hover`
    border-color: ${color.text.link};
    background: ${color.action.ghostHover};
  `}

  /* Doubled class so the selected state also wins over the hover rule. */
  &&[aria-pressed='true'] {
    border-color: ${color.action.primary};
    background: ${color.action.primary};
    color: ${color.action.onPrimary};
  }
`;

/** Small count inside a chip ("Apstādījumi 4"). */
export const ChipCount = styled.span`
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
`;
