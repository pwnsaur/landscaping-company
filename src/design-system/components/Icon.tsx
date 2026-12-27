import styled from 'styled-components';

import { ICON_STROKE, iconPaths, type IconName } from '../icons';

type IconProps = {
  name: IconName;
};

/**
 * Inline SVG icon from the set in `icons.ts`. Sized `1em` and drawn in the
 * current text colour, so it follows the surrounding font size and theme.
 *
 *   <IconButton aria-label='Aizvērt'><Icon name='close' /></IconButton>
 */
export const Icon = ({ name }: IconProps) => (
  <Svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={ICON_STROKE}
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden
  >
    <path d={iconPaths[name]} />
  </Svg>
);

const Svg = styled.svg`
  width: 1em;
  height: 1em;
  flex-shrink: 0;
`;
