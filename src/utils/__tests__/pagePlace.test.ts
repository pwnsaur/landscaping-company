import { currentPlace, topOf } from '../pagePlace';

/** A page of parts one below the other, on a screen 1000 high (the line of sight is at 400). */
const layOut = (heights: number[], scrollY: number, gap = 0) => {
  document.body.innerHTML = `<main>${heights.map(() => '<style></style><section></section>').join('')}</main>`;
  Object.defineProperty(window, 'innerHeight', { value: 1000, configurable: true });
  Object.defineProperty(window, 'scrollY', { value: scrollY, configurable: true });
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: heights.reduce((sum, height) => sum + height, 0),
    configurable: true,
  });
  let top = -scrollY;
  document.querySelectorAll('section').forEach((part, index) => {
    const height = heights[index]!;
    const rect = { top, bottom: top + height, height } as DOMRect;
    part.getBoundingClientRect = () => rect;
    top += height + gap;
  });
};

describe('pagePlace', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('on a page laid out the same it is the same number of pixels', () => {
    layOut([2000, 2000, 2000], 2600);
    const place = currentPlace();
    layOut([2000, 2000, 2000], 0);
    expect(topOf(place)).toBe(2600);
  });

  test('on a page laid out anew it is where the same thing stands', () => {
    // The line of sight is at 3000: in the middle of the second part.
    layOut([2000, 2000, 2000], 2600);
    const place = currentPlace();
    // A turned phone: everything takes half the room. The middle of the second part is at 1500.
    layOut([1000, 1000, 1000], 0);
    expect(topOf(place)).toBe(1100);
  });

  test('between two parts it is as far from the nearer one', () => {
    // The line of sight is at 2070, 30 above the second part.
    layOut([2000, 2000, 2000], 1670, 100);
    const place = currentPlace();
    layOut([1000, 3000, 2500], 0, 100);
    expect(topOf(place)).toBe(670);
  });

  test('the top stays the top', () => {
    layOut([2000, 2000], 0);
    const place = currentPlace();
    layOut([4000, 2000], 0);
    expect(topOf(place)).toBe(0);
  });

  test('without what stood there the pixels have to do', () => {
    layOut([2000, 2000, 2000], 4600);
    const place = currentPlace();
    layOut([2500], 0);
    expect(topOf(place)).toBe(4600);
  });
});
