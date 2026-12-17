import styled from 'styled-components';

import { color, text } from '@/design-system';

/** Text wordmark next to the logo (and in the mobile menu). Placeholder until the final logo lands. */
const Wordmark = styled.span`
  ${text.eyebrow}
  letter-spacing: 0.5em;
  color: ${color.text.muted};
  white-space: nowrap;
`;

export default Wordmark;
