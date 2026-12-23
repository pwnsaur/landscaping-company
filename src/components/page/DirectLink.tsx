import styled from 'styled-components';

import { color, drawnLine, drawnLineShown, hover, text } from '@/design-system';

/** A phone number or an e-mail address, large enough to read out or tap at once. It needs no label to be seen. */
const DirectLink = styled.a`
  ${text.heading}
  display: inline-block;
  color: ${color.text.link};
  ${drawnLine}

  /* Always underlined, faintly; the clay line is drawn over it. */
  box-shadow: 0 1px 0 ${color.border.default};

  ${hover`
    ${drawnLineShown}
  `}
`;

export default DirectLink;
