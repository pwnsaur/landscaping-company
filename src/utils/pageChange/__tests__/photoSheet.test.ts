import { setUpAnimations } from '../../__mocks__/animations';
import { type Place, placeOf } from '../photoPlace';
import { bringHome, clearsOnce, layPhoto, type Start } from '../photoSheet';

const running = setUpAnimations();

let frames = new Map<number, FrameRequestCallback>();
const nextFrame = () => {
  const due = [...frames.values()];
  frames.clear();
  due.forEach((frame) => frame(performance.now()));
};

beforeEach(() => {
  let id = 0;
  frames = new Map();
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
    frames.set(++id, frame);
    return id;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((frame) => void frames.delete(frame));
  document.body.replaceChildren();
});
afterEach(() => jest.restoreAllMocks());

const WIDTH = 400;
const HEIGHT = 300;

/** A photo on a page. One whose file is still on the way has no size of its own yet. */
const photoAt = (top: number, { hasArrived = true } = {}) => {
  const box = document.body.appendChild(document.createElement('div'));
  box.innerHTML = '<div><img alt="" src="/pond.jpg"></div>';
  const image = box.querySelector('img')!;
  Object.defineProperties(image, {
    naturalWidth: { value: hasArrived ? 800 : 0 },
    naturalHeight: { value: hasArrived ? 600 : 0 },
    currentSrc: { value: 'http://localhost/pond-800.jpg' },
  });
  for (const element of [box, image]) {
    element.getBoundingClientRect = () =>
      ({ left: 0, top, width: WIDTH, height: HEIGHT, right: WIDTH, bottom: top + HEIGHT }) as DOMRect;
  }
  return { box, image };
};

/** The photo on the page that is left. */
const startAt = (top: number): Start => {
  const { box, image } = photoAt(top);
  const place = placeOf(box)!;
  box.remove();
  return { box, image, place };
};

const sheets = () => document.querySelectorAll('[aria-hidden="true"]');
const animationsOf = (element: Element) => running.filter((animation) => animation.element === element);
const settled = () => new Promise((resolve) => setTimeout(resolve));
const land = async () => {
  running.forEach((animation) => animation.land());
  await settled();
};

describe('clearsOnce', () => {
  test.each(['wheel', 'touchmove'])('clears as soon as the visitor moves on (%s), and only once', (move) => {
    const clear = jest.fn();
    const landed = clearsOnce(clear);
    expect(clear).not.toHaveBeenCalled();
    window.dispatchEvent(new Event(move));
    window.dispatchEvent(new Event(move));
    landed();
    expect(clear).toHaveBeenCalledTimes(1);
  });

  test('clears when the photo has landed, and leaves later movements alone', () => {
    const clear = jest.fn();
    clearsOnce(clear)();
    window.dispatchEvent(new Event('wheel'));
    window.dispatchEvent(new Event('touchmove'));
    expect(clear).toHaveBeenCalledTimes(1);
  });
});

describe('layPhoto', () => {
  const screen = () => document.body.appendChild(document.createElement('div'));

  test('lays the file that is shown already where the photo was', () => {
    const { frame, photo, picture } = layPhoto(screen(), startAt(100));
    expect(picture).toHaveAttribute('src', 'http://localhost/pond-800.jpg');
    expect(photo).toContainElement(picture);
    expect(photo.style.width).toBe(`${WIDTH}px`);
    expect(photo.style.height).toBe(`${HEIGHT}px`);
    expect(photo.style.transform).toBe('translate(0px, 100px) scale(1)');
    // Cut out of the whole screen: what is above the photo, beside it and below.
    expect(frame.style.clipPath).toBe(
      `inset(100px ${window.innerWidth - WIDTH}px ${window.innerHeight - 100 - HEIGHT}px 0px round 0px)`
    );
  });

  test('takes the photo to its new place, larger or smaller, with its frame', async () => {
    const { frame, photo, travelTo } = layPhoto(screen(), startAt(100));
    const rect = { left: 0, top: 40, width: 2 * WIDTH, height: 2 * HEIGHT };
    const to: Place = { box: rect, photo: rect, cut: { top: 0, right: 0, bottom: 0, left: 0 }, corner: 12 };
    const landed = jest.fn();
    void travelTo(to).then(landed);

    expect(animationsOf(photo)[0]!.frames).toEqual({
      transform: ['translate(0px, 100px) scale(1)', 'translate(0px, 40px) scale(2)'],
    });
    const { clipPath } = animationsOf(frame)[0]!.frames as unknown as { clipPath: string[] };
    expect(clipPath[0]).toBe(frame.style.clipPath);
    expect(clipPath[1]).toMatch(/^inset\(40px .* round 12px\)$/);

    await settled();
    expect(landed).not.toHaveBeenCalled();
    await land();
    expect(landed).toHaveBeenCalled();
  });
});

describe('bringHome', () => {
  /** The page put back needs two frames until everything on it has its place. */
  const setOff = () => {
    nextFrame();
    nextFrame();
  };
  const moves = () => running.filter(({ frames: styles }) => 'transform' in styles);

  test('the photo waits for the page to stand in its place, and then travels home', async () => {
    const { box } = photoAt(300);
    bringHome(startAt(0), box);
    expect(sheets()).toHaveLength(1);
    nextFrame();
    expect(running).toHaveLength(0);
    nextFrame();
    expect(moves()).toHaveLength(1);
    expect(moves()[0]!.frames).toEqual({ transform: ['translate(0px, 0px) scale(1)', 'translate(0px, 300px) scale(1)'] });

    await land();
    expect(sheets()).toHaveLength(0);
  });

  test('its own place stays empty until it is nearly there', async () => {
    const { box } = photoAt(300);
    bringHome(startAt(0), box);
    setOff();
    const [resting] = animationsOf(box);
    expect(resting!.frames).toMatchObject({ opacity: [0, 0, 1, 1] });
    expect(resting!.cancel).not.toHaveBeenCalled();
    await land();
    expect(resting!.cancel).toHaveBeenCalled();
  });

  test('a photo whose file is still on the way there finds its place all the same', () => {
    const { box } = photoAt(300, { hasArrived: false });
    bringHome(startAt(0), box);
    setOff();
    expect(moves()).toHaveLength(1);
  });

  test.each([
    ['is further down the page', () => photoAt(window.innerHeight + 10).box],
    ['is no longer there', () => document.body.appendChild(document.createElement('div'))],
  ])('when its place %s, the photo just fades', async (_, home) => {
    const box = home();
    bringHome(startAt(0), box);
    setOff();
    expect(moves()).toHaveLength(0);
    expect(animationsOf(box)).toHaveLength(0);
    expect(running.length).toBeGreaterThan(0);
    await land();
    expect(sheets()).toHaveLength(0);
  });

  test('somebody who moves on before it has set off sees the page at once', () => {
    const { box } = photoAt(300);
    bringHome(startAt(0), box);
    nextFrame();
    window.dispatchEvent(new Event('wheel'));
    expect(sheets()).toHaveLength(0);
    nextFrame();
    expect(running).toHaveLength(0);
  });

  test('and so does somebody who moves on while it travels', async () => {
    const { box } = photoAt(300);
    bringHome(startAt(0), box);
    setOff();
    window.dispatchEvent(new Event('touchmove'));
    expect(sheets()).toHaveLength(0);
    expect(animationsOf(box)[0]!.cancel).toHaveBeenCalledTimes(1);
    await land();
    expect(animationsOf(box)[0]!.cancel).toHaveBeenCalledTimes(1);
  });
});
