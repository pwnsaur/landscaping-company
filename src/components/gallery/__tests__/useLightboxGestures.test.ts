import { fireEvent, renderHook } from '@testing-library/react';

import { IDENTITY, type ZoomState } from '../geometry';
import useLightboxGestures, { type LightboxControls } from '../useLightboxGestures';

const STAGE = { width: 1000, height: 800 };
/** In the middle of the stage. */
const PHOTO = new DOMRect(200, 200, 600, 400);
const MIDDLE = { x: 500, y: 400 };
const BESIDE = { x: 50, y: 50 };

const box = (rect: DOMRect) => {
  const element = document.createElement('div');
  Object.defineProperties(element, {
    clientWidth: { value: rect.width },
    clientHeight: { value: rect.height },
    offsetWidth: { value: rect.width },
    offsetHeight: { value: rect.height },
  });
  element.getBoundingClientRect = () => rect;
  return element;
};

const setup = (zoom: ZoomState = IDENTITY) => {
  let now = 1000;
  let shown = zoom;
  const stage = box(new DOMRect(0, 0, STAGE.width, STAGE.height));
  const photo = box(PHOTO);
  const controls = {
    isInteractive: jest.fn(() => true),
    zoom: () => shown,
    setZoom: jest.fn((next: ZoomState) => {
      shown = next;
    }),
    zoomLevels: () => ({ toggle: 2, max: 4 }),
    frame: () => photo,
    photo: () => photo,
    dragSwipe: jest.fn(),
    releaseSwipe: jest.fn(),
    dragDismiss: jest.fn(),
    releaseDismiss: jest.fn(),
    go: jest.fn(),
    close: jest.fn(),
  } satisfies LightboxControls;
  const { unmount } = renderHook(() => useLightboxGestures({ current: stage }, controls));

  const send = (type: string, at: { x: number; y: number }, { id = 1, pointerType = 'touch', after = 16 } = {}) => {
    now += after;
    // jsdom has no PointerEvent.
    const event = new MouseEvent(type, { clientX: at.x, clientY: at.y, bubbles: true });
    Object.defineProperties(event, { pointerId: { value: id }, pointerType: { value: pointerType }, timeStamp: { value: now } });
    fireEvent(stage, event);
  };
  /** One finger from place to place. It rests before it lets go, unless it flicks. */
  const drag = (from: { x: number; y: number }, by: { x: number; y: number }, { isFlick = false } = {}) => {
    send('pointerdown', from);
    for (const part of [0.25, 0.5, 0.75, 1]) send('pointermove', { x: from.x + by.x * part, y: from.y + by.y * part });
    send('pointerup', { x: from.x + by.x, y: from.y + by.y }, { after: isFlick ? 1 : 400 });
  };
  const tap = (at: { x: number; y: number }, pointerType = 'touch') => {
    send('pointerdown', at, { pointerType });
    send('pointerup', at, { pointerType });
  };
  const wheel = (movement: WheelEventInit) => fireEvent.wheel(stage, { clientX: MIDDLE.x, clientY: MIDDLE.y, ...movement });

  return { controls, stage, send, drag, tap, wheel, unmount, zoom: () => shown };
};

describe('useLightboxGestures', () => {
  test.each([
    ['far to the left', { x: -300, y: 10 }, false, 1],
    ['far to the right', { x: 300, y: 10 }, false, -1],
    ['a little, and back to its place', { x: -60, y: 0 }, false, 0],
    ['a little, but fast', { x: -60, y: 0 }, true, 1],
  ])('sideways: %s', (_, by, isFlick, direction) => {
    const { controls, drag } = setup();
    drag(MIDDLE, by, { isFlick });

    expect(controls.dragSwipe).toHaveBeenLastCalledWith(by.x);
    expect(controls.releaseSwipe.mock.calls).toEqual([[direction]]);
    expect(controls.dragDismiss).not.toHaveBeenCalled();
  });

  describe('from the left edge', () => {
    const EDGE = { x: 2, y: 400 };
    const { CSS } = globalThis;
    const onIphone = (is: boolean) => {
      globalThis.CSS = { supports: () => is } as unknown as typeof globalThis.CSS;
    };
    afterEach(() => {
      globalThis.CSS = CSS;
    });

    test('an iPhone goes back, and the photo stays', () => {
      onIphone(true);
      const { controls, drag } = setup();
      drag(EDGE, { x: 300, y: 4 }, { isFlick: true });
      expect(controls.dragSwipe).not.toHaveBeenCalled();
      expect(controls.releaseSwipe).not.toHaveBeenCalled();

      drag(MIDDLE, { x: 300, y: 4 });
      expect(controls.releaseSwipe.mock.calls).toEqual([[-1]]);
    });

    test('a pull still closes on an iPhone', () => {
      onIphone(true);
      const { controls, drag } = setup();
      drag(EDGE, { x: 5, y: 200 });
      expect(controls.releaseDismiss.mock.calls).toEqual([[true]]);
    });

    test('other phones turn the photo from there too', () => {
      onIphone(false);
      const { controls, drag } = setup();
      drag(EDGE, { x: 300, y: 4 });
      expect(controls.releaseSwipe.mock.calls).toEqual([[-1]]);
    });
  });

  test.each([
    ['far down', { x: 5, y: 200 }, false, true],
    ['far up', { x: 5, y: -200 }, false, true],
    ['a little', { x: 0, y: 60 }, false, false],
    ['a little, but fast', { x: 0, y: 60 }, true, true],
  ])('pulled away: %s', (_, by, isFlick, isClosed) => {
    const { controls, drag } = setup();
    drag(MIDDLE, by, { isFlick });

    expect(controls.dragDismiss).toHaveBeenLastCalledWith(by.x, by.y);
    expect(controls.releaseDismiss.mock.calls).toEqual([[isClosed]]);
    expect(controls.dragSwipe).not.toHaveBeenCalled();
  });

  test('a tap beside the photo closes, on the photo it does nothing yet', () => {
    const { controls, tap } = setup();
    tap(MIDDLE);
    expect(controls.close).not.toHaveBeenCalled();
    tap(BESIDE);
    expect(controls.close).toHaveBeenCalledTimes(1);
  });

  test('two quick taps go closer at that place, and two more go back', () => {
    const { tap, zoom } = setup();
    tap({ x: 560, y: 400 });
    tap({ x: 562, y: 401 });
    expect(zoom().scale).toBe(2);
    // What was under the finger, 62 px right of the middle, stays there.
    expect(zoom().x).toBeCloseTo(-62);
    tap(MIDDLE);
    tap(MIDDLE);
    expect(zoom()).toEqual(IDENTITY);
  });

  test('with a mouse one click is enough', () => {
    const { controls, tap, zoom } = setup();
    tap(MIDDLE, 'mouse');
    expect(zoom().scale).toBe(2);
    tap(BESIDE, 'mouse');
    expect(controls.close).toHaveBeenCalledTimes(1);
  });

  test('two fingers pull the photo closer, and the one that stays moves it', () => {
    const { controls, stage, send, zoom } = setup();
    send('pointerdown', { x: 450, y: 400 }, { id: 1 });
    send('pointerdown', { x: 550, y: 400 }, { id: 2 });
    expect(stage.dataset.gesture).toBe('pinch');
    send('pointermove', { x: 350, y: 400 }, { id: 1 });
    send('pointermove', { x: 650, y: 400 }, { id: 2 });
    expect(zoom().scale).toBeCloseTo(3);
    expect(zoom().x).toBeCloseTo(0);

    send('pointerup', { x: 650, y: 400 }, { id: 2 });
    expect(stage.dataset.gesture).toBe('pan');
    send('pointermove', { x: 390, y: 420 }, { id: 1 });
    expect(zoom()).toEqual({ scale: 3, x: 40, y: 20 });
    send('pointerup', { x: 390, y: 420 }, { id: 1 });
    expect(stage.dataset.gesture).toBeUndefined();
    expect(controls.close).not.toHaveBeenCalled();
  });

  test.each(['pointerup', 'pointercancel'])('one of three fingers goes (%s): the photo keeps its size, and the other two go on', (type) => {
    const { stage, send, zoom } = setup();
    send('pointerdown', { x: 450, y: 400 }, { id: 1 });
    send('pointerdown', { x: 550, y: 400 }, { id: 2 });
    send('pointerdown', { x: 750, y: 400 }, { id: 3 });
    send('pointermove', { x: 650, y: 400 }, { id: 2 });
    expect(zoom().scale).toBeCloseTo(2);

    send(type, { x: 450, y: 400 }, { id: 1 });
    send('pointermove', { x: 750, y: 400 }, { id: 3 });
    expect(stage.dataset.gesture).toBe('pinch');
    expect(zoom().scale).toBeCloseTo(2);
    send('pointermove', { x: 800, y: 400 }, { id: 3 });
    expect(zoom().scale).toBeCloseTo(3);
  });

  test('a photo that is closer moves only as far as its edge', () => {
    const { drag, zoom } = setup({ scale: 2, x: 0, y: 0 });
    drag(MIDDLE, { x: 900, y: 0 });
    // 1200 px wide on a stage of 1000: 100 px to each side.
    expect(zoom()).toEqual({ scale: 2, x: 100, y: 0 });
  });

  test('a second finger ends a swipe without its effect', () => {
    const { controls, send } = setup();
    send('pointerdown', MIDDLE);
    send('pointermove', { x: 300, y: 400 });
    send('pointerdown', { x: 600, y: 400 }, { id: 2 });
    expect(controls.releaseSwipe.mock.calls).toEqual([[0]]);
  });

  test('so does the browser taking the finger over', () => {
    const { controls, stage, send } = setup();
    send('pointerdown', MIDDLE);
    send('pointermove', { x: 500, y: 600 });
    send('pointercancel', { x: 500, y: 600 });
    expect(controls.releaseDismiss.mock.calls).toEqual([[false]]);
    expect(stage.dataset.gesture).toBeUndefined();
  });

  test('a trackpad moves one photo for each swipe, however long it glides on', () => {
    jest.useFakeTimers();
    const { controls, wheel } = setup();
    for (let event = 0; event < 20; event += 1) wheel({ deltaX: 30, deltaY: 2 });
    expect(controls.go.mock.calls).toEqual([[1]]);
    jest.advanceTimersByTime(500);
    for (let event = 0; event < 20; event += 1) wheel({ deltaX: -30, deltaY: 2 });
    expect(controls.go.mock.calls).toEqual([[1], [-1]]);
    jest.useRealTimers();
  });

  test('a pinch on a trackpad goes closer, and two fingers move the photo then', () => {
    const { controls, wheel, zoom } = setup();
    wheel({ deltaY: -100, ctrlKey: true });
    expect(zoom().scale).toBeCloseTo(Math.E);
    const { x } = zoom();
    wheel({ deltaX: 50, deltaY: 0 });
    expect(zoom().x).toBeCloseTo(x - 50);
    expect(controls.go).not.toHaveBeenCalled();
  });

  test('nothing is heard while the viewer opens or closes, or once it is gone', () => {
    const { controls, drag, tap, unmount } = setup();
    controls.isInteractive.mockReturnValue(false);
    drag(MIDDLE, { x: -300, y: 0 });
    tap(BESIDE);
    controls.isInteractive.mockReturnValue(true);
    unmount();
    drag(MIDDLE, { x: -300, y: 0 });
    tap(BESIDE);
    expect(controls.dragSwipe).not.toHaveBeenCalled();
    expect(controls.close).not.toHaveBeenCalled();
  });
});
