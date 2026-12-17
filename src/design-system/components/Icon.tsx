import styled from 'styled-components';

import { ICON_STROKE, iconPaths, type IconName } from '../icons';

type IconProps = {
  name: IconName;
  /** Accessible name. Leave out when the icon is decorative or its button has an `aria-label`. */
  label?: string;
  className?: string;
};

/**
 * Inline SVG icon from the set in `icons.ts`. Sized `1em` and drawn in the
 * current text colour, so it follows the surrounding font size and theme.
 *
 *   <IconButton aria-label='Aizvērt'><Icon name='close' /></IconButton>
 */
export const Icon = ({ name, label, className }: IconProps) => (
  <Svg
    className={className}
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={ICON_STROKE}
    strokeLinecap='round'
    strokeLinejoin='round'
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    focusable='false'
  >
    <path d={iconPaths[name]} />
  </Svg>
);

const Svg = styled.svg`
  width: 1em;
  height: 1em;
  flex-shrink: 0;
`;
