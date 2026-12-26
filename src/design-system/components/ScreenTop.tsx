import styled from 'styled-components';

import { space } from '../vars';

/**
 * For everything that covers the whole screen (`WholeScreen`), as the last thing in it. At the top of
 * a page nothing can lie under the clock of an iPhone, because the page begins below it. Safari fills
 * that strip with the colour of whatever is `fixed` along the edge (WebKit:
 * `LocalFrameView::fixedContainerEdges`), so the colour is said here. Never along the lower edge: the
 * strip behind the address bar would turn solid.
 */
export const ScreenTop = ({ colour }: { colour: string }) => <End style={{ backgroundColor: colour }} />;

/** Has a colour and doesn't show it: only the content is painted, and the padding leaves no room for any. */
const End = styled.div`
  position: fixed;
  inset: 0 0 auto;
  /* Safari overlooks what is 10px high or less. */
  height: ${space[4]};
  padding-inline: 50%;
  background-clip: content-box;
  pointer-events: none;
`;
