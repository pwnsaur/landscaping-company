import type { ComponentPropsWithRef } from 'react';
import styled from 'styled-components';

import { z } from '../vars';
import { alongPage, heldOnScreen, wideAsScreen } from '../wholeScreen';

import Portal from './Portal';

/**
 * Lies over the whole screen: the phone menu, the photo viewer. Never `position: fixed`, see
 * `wholeScreen.ts`, which also says how things in it reach behind the address bar of an iPhone.
 */
export const WholeScreen = (props: ComponentPropsWithRef<'div'>) => (
  <Portal>
    <AlongPage>
      <Held>
        <Screen {...props} />
      </Held>
    </AlongPage>
  </Portal>
);

const AlongPage = styled.div`
  ${alongPage}
  z-index: ${z.overlay};
`;

const Held = styled.div`
  ${heldOnScreen}
`;

const Screen = styled.div`
  ${wideAsScreen}
`;
