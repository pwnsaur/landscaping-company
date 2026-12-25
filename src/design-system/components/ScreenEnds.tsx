import styled from 'styled-components';

import { space } from '../vars';

type ScreenEndsProps = {
  /** Colours to go on with under the clock and behind the address bar. */
  top: string;
  bottom: string;
};

/**
 * For everything that covers the whole screen, as the last thing in it. On iPhones a page goes on
 * under the clock and behind Safari's address bar, but nothing `fixed` does: it is cut off there, and
 * Safari fills those strips with a colour of its choice. It looks for one when the element comes onto
 * the page. A menu that is still on its way in has none yet, and the page shows below it; a photo
 * viewer that is just getting dark gives a grey. So the colours are said here. Safari reads them from
 * the style of what is `fixed` along an edge (WebKit: `LocalFrameView::fixedContainerEdges`).
 */
export const ScreenEnds = ({ top, bottom }: ScreenEndsProps) => (
  <>
    <End style={{ top: 0, backgroundColor: top }} />
    <End style={{ bottom: 0, backgroundColor: bottom }} />
  </>
);

/** Has a colour and doesn't show it: only the content is painted, and the padding leaves no room for any. */
const End = styled.div`
  position: fixed;
  inset-inline: 0;
  /* Safari overlooks what is 10px high or less. */
  height: ${space[4]};
  padding-inline: 50%;
  background-clip: content-box;
  pointer-events: none;
`;
