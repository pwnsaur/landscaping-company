import { keepPage } from '@/utils/pageReturn';
import { carryPhoto } from '@/utils/photoTravel';

const pages = { seePage: jest.fn(), openPages: jest.fn() };
let isThere = false;
const mockPart = { load: jest.fn(), get: () => (isThere ? pages : undefined) };
let mockIsPhone = true;
jest.mock('../isIos', () => ({ isIos: () => mockIsPhone }));
jest.mock('../iosPart', () => ({
  iosPart: () => ({ load: () => mockPart.load(), get: () => mockPart.get() }),
}));

/** Presses a link and says whether the page began to watch where its photos are. */
const press = (attributes: Record<string, string>, how: MouseEventInit = {}) => {
  const link = document.body.appendChild(document.createElement('a'));
  for (const [name, value] of Object.entries(attributes)) link.setAttribute(name, value);
  // jsdom can't open pages, and Next doesn't let the browser do it either.
  link.addEventListener('click', (event) => event.preventDefault());
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...how }));
  return frames.length > 0;
};

let frames: FrameRequestCallback[] = [];
const nextFrame = () => {
  const [frame] = frames.splice(0);
  frame?.(performance.now());
};

beforeEach(() => {
  frames = [];
  jest.clearAllMocks();
  isThere = false;
  window.history.replaceState(null, '', '/projects');
  document.body.replaceChildren();
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => frames.push(frame));
});

afterEach(() => jest.restoreAllMocks());

test.each<[string, Record<string, string>, MouseEventInit]>([
  ['an e-mail address', { href: 'mailto:info@example.com' }, {}],
  ['a phone number', { href: 'tel:+37120000000' }, {}],
  ['another site', { href: 'https://example.com/projects/pond' }, {}],
  ['a new tab', { href: '/projects/pond', target: '_blank' }, {}],
  ['a new tab, with the key held', { href: '/projects/pond' }, { metaKey: true }],
  ['the same page', { href: '/projects?kategorija=pond' }, {}],
])('a link to %s keeps nothing busy', (_, attributes, how) => {
  expect(press(attributes, how)).toBe(false);
});

test('a link to another page watches the photos until that page is there', () => {
  expect(press({ href: '/projects/pond' })).toBe(true);
  nextFrame();
  expect(frames).toHaveLength(1);

  window.history.pushState(null, '', '/projects/pond');
  nextFrame();
  expect(frames).toHaveLength(0);
});

describe('on an iPhone', () => {
  // jsdom has no `animate`, and without it the page would just change.
  beforeEach(() => { Element.prototype.animate = jest.fn(); });
  afterEach(() => Reflect.deleteProperty(Element.prototype, 'animate'));

  const photoAt = (top: number) => {
    const box = document.body.appendChild(document.createElement('div'));
    box.innerHTML = '<img alt="" src="/pond.jpg">';
    const image = box.querySelector('img')!;
    Object.defineProperties(image, { naturalWidth: { value: 800 }, naturalHeight: { value: 600 }, complete: { value: true } });
    for (const element of [box, image]) {
      element.getBoundingClientRect = () => ({ left: 0, top, width: 400, height: 300, right: 400, bottom: top + 300 }) as DOMRect;
    }
    return box;
  };

  const goTo = (path: string) => {
    const card = photoAt(100);
    const leave = carryPhoto('pond', card, false);
    press({ href: path });
    nextFrame();
    leave?.();
    window.history.pushState(null, '', path);
    const cover = photoAt(60);
    carryPhoto('pond', cover, false);
    return { card, cover };
  };

  test('the pages move themselves, from how the last one was seen', () => {
    isThere = true;
    const { card, cover } = goTo('/projects/pond');
    expect(pages.seePage).toHaveBeenCalled();
    expect(pages.openPages).toHaveBeenCalledTimes(1);
    expect(pages.openPages).toHaveBeenCalledWith(expect.objectContaining({ box: card }), cover);
  });

  test('a card sets off from the press itself, even if the next page is there before the next frame', () => {
    isThere = true;
    // Names of their own: what other tests left behind must not travel here.
    const [card, other] = [photoAt(100), photoAt(100)];
    const leave = [carryPhoto('meadow', card, true), carryPhoto('orchard', other, true)];
    const link = document.body.appendChild(document.createElement('a'));
    link.href = '/projects/meadow';
    link.append(card);
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    for (const end of leave) end();
    window.history.pushState(null, '', '/projects/meadow');
    const cover = photoAt(60);
    carryPhoto('orchard', photoAt(400), false);
    carryPhoto('meadow', cover, false);
    expect(pages.openPages).toHaveBeenCalledTimes(1);
    const [start, end] = pages.openPages.mock.calls[0] as [{ box: HTMLElement }, HTMLElement];
    expect(start.box).toBe(card);
    expect(end).toBe(cover);
  });

  test('the same page in another language only changes its words', () => {
    isThere = true;
    keepPage();
    const { cover } = goTo('/en/projects');
    window.dispatchEvent(new Event('pointerdown'));
    expect(pages.openPages).not.toHaveBeenCalled();
    expect(cover.animate).not.toHaveBeenCalled();
  });

  test('a press fetches what moves them, and until it is there the page simply changes', () => {
    const { cover } = goTo('/projects/terrace');
    expect(mockPart.load).toHaveBeenCalled();
    expect(document.documentElement.dataset.portal).toBeUndefined();
    expect(cover.animate).not.toHaveBeenCalled();
    expect(document.querySelector('body > [aria-hidden]')).toBeNull();
  });
});

describe('something else is pressed while a page still opens', () => {
  const end = jest.fn();
  const pressed = jest.fn();
  /** What React does with a page that is ready: it waits for the transition of the one before. */
  let showNextPage: () => Promise<unknown>;
  let leavePage: ReturnType<typeof carryPhoto>;

  beforeEach(() => {
    mockIsPhone = false;
    const over = Promise.resolve();
    // As in a browser, where `finished` is no property of its own.
    const transition = Object.create({ get finished() { return over; } }, {
      ready: { value: Promise.resolve() },
      skipTransition: { value: end },
    }) as ViewTransition;
    showNextPage = async () => { await transition.finished; };

    const box = () => {
      const element = document.body.appendChild(document.createElement('div'));
      element.innerHTML = '<img alt="" src="/pond.jpg">';
      const image = element.querySelector('img')!;
      Object.defineProperties(image, { naturalWidth: { value: 800 }, naturalHeight: { value: 600 } });
      element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 }) as DOMRect;
      return element;
    };
    const leave = carryPhoto('pond', box(), false);
    press({ href: '/projects/pond' });
    leave();
    window.history.pushState(null, '', '/projects/pond');
    Object.assign(document, { activeViewTransition: transition });
    leavePage = carryPhoto('pond', box(), false);
    jest.clearAllMocks();
  });
  afterEach(() => {
    leavePage();
    mockIsPhone = true;
    Reflect.deleteProperty(document, 'activeViewTransition');
  });

  /** In a transition the browser finds only what is behind the link: the page's root, if all of it moves. */
  const pointAt = (x: number, y: number, how: MouseEventInit = {}, behind = document.documentElement) => {
    const link = document.body.appendChild(document.createElement('a'));
    link.href = '/about';
    link.checkVisibility = () => true;
    link.getClientRects = () => [{ left: 100, right: 160, top: 10, bottom: 40 }] as unknown as DOMRectList;
    link.addEventListener('click', (event) => { event.preventDefault(); pressed(); });
    behind.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail: 1, ...how }));
  };

  test('the photo travels on until the next page is there, and then makes way', async () => {
    press({ href: '/about' });
    press({ href: '/contacts' });
    await Promise.resolve();
    expect(end).not.toHaveBeenCalled();
    await showNextPage();
    expect(end).toHaveBeenCalled();
  });

  test('left alone, it travels all the way', async () => {
    await showNextPage();
    expect(end).not.toHaveBeenCalled();
  });

  test.each<[string, () => HTMLElement]>([
    ['the whole page moves', () => document.documentElement],
    ['only the top bar and the photo do', () => document.body],
  ])('a link pressed with a pointer gets its press: %s', async (_, behind) => {
    pointAt(120, 20, {}, behind());
    expect(pressed).toHaveBeenCalledTimes(1);
    await showNextPage();
    expect(end).toHaveBeenCalled();
  });

  test.each<[string, number, MouseEventInit]>([
    ['beside every link', 300, {}],
    ['a second time, as in a double-click', 120, { detail: 2 }],
    ['with a key that opens a new tab', 120, { metaKey: true }],
  ])('a press %s changes nothing', async (_, x, how) => {
    pointAt(x, 20, how);
    expect(pressed).not.toHaveBeenCalled();
    await showNextPage();
    expect(end).not.toHaveBeenCalled();
  });
});
