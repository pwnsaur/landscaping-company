import type { Place } from '../photoPlace';
import { openOnSheet, type Start } from '../photoSheet';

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

/** The page of a list was left, React has taken it out, and a project's page is there. */
const setUp = ({ top = 100 } = {}) => {
  const left = document.createElement('main');
  left.id = 'main';
  const from = photoAt(500);
  left.append('The list', from.box);
  const place: Place = { box: rect(500), photo: rect(500), cut: { top: 0, right: 0, bottom: 0, left: 0 }, corner: 0 };
  const start: Start = { ...from, place, mist: 0.27, styles: [document.createElement('style')] };

  document.body.innerHTML = '<div id="content"><main id="main">The project</main></div>';
  const { box } = photoAt(top);
  const next = document.querySelector('main')!;
  next.append(box);
  return { start, box, next, left };
};

const sheets = () => document.querySelectorAll('body > [aria-hidden="true"]');
const landed = async () => {
  running.forEach(({ end }) => end());
  await new Promise((resolve) => setTimeout(resolve));
};

test('the page that was left stands on the sheet, out of reach, until the photo has landed', async () => {
  const { start, box, next, left } = setUp();
  openOnSheet(start, box);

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

test.each(['wheel', 'touchmove'])('nothing stays in the way of a visitor who moves on (%s)', (move) => {
  const { start, box, next } = setUp();
  openOnSheet(start, box);
  window.dispatchEvent(new Event(move));
  expect(sheets()).toHaveLength(0);
  expect(next.dataset.portalPart).toBeUndefined();
});

test('where the photo is not in view on the new page, the old page just dissolves', async () => {
  const { start, box, next } = setUp({ top: 5000 });
  openOnSheet(start, box);
  expect(sheets()).toHaveLength(1);
  expect(next.dataset.portalPart).toBeUndefined();
  await landed();
  expect(sheets()).toHaveLength(0);
});

test('a page that is still there is left alone', () => {
  const { start, box, left } = setUp();
  document.body.append(left);
  openOnSheet(start, box);
  expect(sheets()).toHaveLength(0);
});
