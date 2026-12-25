import styled from 'styled-components';

import { color, drawnLine, drawnLineShown, easyToHit, hover, text } from '@/design-system';

/** A phone number or an e-mail address, large enough to read out or tap at once. It needs no label to be seen. */
const DirectLink = styled.a`
  ${text.heading}
  display: inline-block;
  ${easyToHit}
  color: ${color.text.link};
  ${drawnLine}
  /* Always underlined, faintly; the clay line is drawn over it. */
  background-image:
    linear-gradient(${color.accent.default}, ${color.accent.default}),
    linear-gradient(${color.border.default}, ${color.border.default});
  background-position: 100% 100%, 0 100%;
  background-size: 0 1px, 100% 1px;

  ${hover`
    ${drawnLineShown}
  `}
`;

export default DirectLink;
