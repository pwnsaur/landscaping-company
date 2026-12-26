import { SHELL_ID } from '@/design-system';

import { openPages, seePage } from '../pageSheet';
import type { Place } from '../photoPlace';
import type { Start } from '../photoSheet';

/** What was started on which element, and how to let it end. */
let running: { element: Element; end: () => void; cancel: jest.Mock }[] = [];

beforeEach(() => {
  running = [];
  Element.prototype.animate = function (this: Element) {
    let end = () => {};
    const finished = new Promise<void>((resolve) => (end = resolve));
    const cancel = jest.fn();
    running.push({ element: this, end, cancel });
    return { finished, cancel } as unknown as Animation;
  };
});
afterEach(() => Reflect.deleteProperty(Element.prototype, 'animate'));

const rect = (top: number) => ({ left: 0, top, width: 400, height: 300, right: 400, bottom: top + 300 }) as DOMRect;

const photoAt = (top: number) => {
  const box = document.createElement('div');
  box.innerHTML = '<div><img alt="" src="/pond.jpg"><span></span></div>';
  const image = box.querySelector('img')!;
  Object.defineProperties(image, { naturalWidth: { value: 800 }, naturalHeight: { value: 600 }, currentSrc: { value: '/pond.jpg' } });
  for (const element of [box, image]) element.getBoundingClientRect = () => rect(top);
  return { box, image };
};

/** The page of a list is seen for the last time, React takes it out, and a project's page is there. */
const setUp = ({ top = 100 } = {}) => {
  const left = document.createElement('main');
  left.id = 'main';
  const from = photoAt(500);
  left.append('The list', from.box);
  document.body.innerHTML = `<div id="${SHELL_ID}"><div id="content"><style></style></div></div>`;
  document.querySelector('#content')!.append(left);
  const place: Place = { box: rect(500), photo: rect(500), cut: { top: 0, right: 0, bottom: 0, left: 0 }, corner: 0 };
  const start: Start = { ...from, place };
  return {
    start,
    left,
    leave: () => {
      seePage([start]);
      left.remove();
      document.body.innerHTML = `<div id="${SHELL_ID}"><header>The top bar</header><div id="content"><main id="main">The project</main></div></div>`;
      const { box } = photoAt(top);
      const next = document.querySelector('main')!;
      next.append(box);
      return { box, next };
    },
  };
};

const open = async (...way: Parameters<typeof openPages>) => {
  openPages(...way);
  await Promise.resolve();
};

/** In the shell, where the top bar is: from outside a sheet could only cover it. */
const sheets = () => document.querySelectorAll(`#${SHELL_ID} > [aria-hidden="true"]`);
const landed = async () => {
  running.forEach(({ end }) => end());
  await new Promise((resolve) => setTimeout(resolve));
};

test('the page that was left stands on the sheet, out of reach, until the photo has landed', async () => {
  const { start, left, leave } = setUp();
  const { box, next } = leave();
  await open(start, box);

  expect(sheets()).toHaveLength(1);
  expect(sheets()[0]).toContainElement(left);
  expect(left.closest('[data-portal-part="last"]')).not.toBeNull();
  expect(left.closest('[data-portal-part="light"]')).toHaveProperty('inert', true);
  expect(sheets()[0]!.querySelector('style')).not.toBeNull();
  // Whoever looks for the page finds the new one.
  expect(document.getElementById('main')).toBe(next);
  expect(document.querySelector('main')).toBe(next);
  expect(next.dataset.portalPart).toBe('next');

  await landed();
  expect(sheets()).toHaveLength(0);
  expect(next.dataset.portalPart).toBeUndefined();
  expect(next.getAttribute('style') ?? '').toBe('');
  expect(running.find(({ element }) => element === box)!.cancel).toHaveBeenCalled();
});

test.each(['wheel', 'touchmove'])('nothing stays in the way of a visitor who moves on (%s)', async (move) => {
  const { start, leave } = setUp();
  const { box, next } = leave();
  await open(start, box);
  expect(sheets()).toHaveLength(1);
  window.dispatchEvent(new Event(move));
  expect(sheets()).toHaveLength(0);
  expect(next.dataset.portalPart).toBeUndefined();
});

test('where the photo is not in view on the new page, the old page just dissolves', async () => {
  const { start, leave } = setUp({ top: 5000 });
  const { box, next } = leave();
  await open(start, box);
  expect(sheets()).toHaveLength(1);
  expect(next.dataset.portalPart).toBeUndefined();
  await landed();
  expect(sheets()).toHaveLength(0);
});

describe('a header on the sheet', () => {
  test('is the title of the page, and dissolves with it', async () => {
    const { start, left, leave } = setUp();
    left.insertAdjacentHTML('afterbegin', '<header>The title</header>');
    const { box } = leave();
    await open(start, box);
    expect(sheets()[0]).toContainElement(left.querySelector('header'));
    expect(left.querySelector('header')!.style.visibility).toBe('');
  });

  test('is hidden if it is the top bar, taken out with everything: the new page has it already', async () => {
    const { start, left, leave } = setUp();
    left.insertAdjacentHTML('afterbegin', '<header>The title</header>');
    const { box } = leave();
    const everything = document.createElement('div');
    everything.innerHTML = '<header>The old top bar</header>';
    everything.append(left);
    await open(start, box);
    const [bar, title] = everything.querySelectorAll('header');
    expect(bar!.style.visibility).toBe('hidden');
    expect(title!.style.visibility).toBe('');
  });
});

test('a page that is still there is left alone', async () => {
  const { start, left, leave } = setUp();
  const { box } = leave();
  document.body.append(left);
  await open(start, box);
  expect(sheets()).toHaveLength(0);
});

test('of several photos on both pages, the first that is seen before and after shows the way', async () => {
  const { start, left, leave } = setUp();
  const { box: cover, next } = leave();
  const below = photoAt(5000).box;
  next.append(below);
  const pond = { ...start, ...photoAt(300) };
  left.append(pond.box);

  openPages(pond, below);
  await open(start, cover);
  expect(sheets()).toHaveLength(1);
  expect(running.some(({ element }) => element === cover)).toBe(true);
});

test('the pressed photo travels itself: a copy would have to load first, and be missing until then', async () => {
  const { start, leave } = setUp();
  const { box } = leave();
  await open(start, box);
  expect(sheets()[0]!.querySelector('[data-portal-part="photo"] img')).toBe(start.image);
});

describe('what moves with the scroll', () => {
  class Effect {
    pseudoElement = null;
    constructor(readonly target: Element, private readonly property: string) {}
    getKeyframes = () => [{ offset: 0, computedOffset: 0, easing: 'linear', composite: 'auto', [this.property]: '0' }];
  }
  beforeEach(() => Object.assign(window, { KeyframeEffect: Effect }));
  afterEach(() => Reflect.deleteProperty(window, 'KeyframeEffect'));

  test('stays as it was seen last, instead of beginning anew on the sheet', async () => {
    const { start, left, leave } = setUp();
    const card = left.appendChild(document.createElement('div'));
    card.style.opacity = '0.7';
    left.getAnimations = () => [{ timeline: {}, effect: new Effect(card, 'opacity') }] as unknown as Animation[];
    const { box } = leave();
    // Out of the page and in again, its animation would begin at nothing.
    card.style.opacity = '';
    left.getAnimations = () => [];
    await open(start, box);
    expect(card).toHaveStyle({ opacity: '0.7', animation: 'none' });
  });
});
