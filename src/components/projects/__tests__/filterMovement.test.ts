import { travel } from '../filterMovement';

const place = (element: HTMLElement, box: Partial<Record<'offsetLeft' | 'offsetTop' | 'offsetWidth', number>>) => {
  Object.entries(box).forEach(([name, value]) => Object.defineProperty(element, name, { value }));
  if (box.offsetWidth) element.style.width = `${box.offsetWidth}px`;
  return element;
};

/** A row 900 px long, on a phone 400 px wide or on a wide screen. */
const setUp = ({ room = 400 } = {}) => {
  const shelf = document.createElement('div');
  const options = document.createElement('div');
  const fill = document.createElement('div');
  Object.defineProperty(shelf, 'clientWidth', { value: room });
  Object.defineProperty(shelf, 'scrollWidth', { value: Math.max(900, room) });
  place(options, { offsetLeft: 20 });
  const near = place(document.createElement('button'), { offsetLeft: 0, offsetTop: 0, offsetWidth: 80 });
  const far = place(document.createElement('button'), { offsetLeft: 500, offsetTop: 0, offsetWidth: 160 });
  [shelf, options, fill].forEach((element) => {
    element.animate = jest.fn();
    element.getAnimations = () => [];
  });
  return { row: { shelf, options, fill }, near, far };
};

const { matchMedia, getComputedStyle } = window;
beforeEach(() => {
  // jsdom doesn't know `translate`, and nothing about elements outside the page.
  window.getComputedStyle = ({ style }: Element & { style?: CSSStyleDeclaration }) =>
    ({ translate: style?.translate || 'none', width: style?.width || 'auto' }) as CSSStyleDeclaration;
});
afterEach(() => Object.assign(window, { matchMedia, getComputedStyle }));

describe('travel', () => {
  test('the fill sets off where it was, and the row follows until the option is in the middle', () => {
    const { row, near, far } = setUp();
    travel(row, far, near);

    expect(row.shelf.scrollLeft).toBe(400);
    expect(row.fill.animate).toHaveBeenCalledWith(
      [
        { translate: '-500px 0px', width: '80px' },
        { translate: '0px 0px', width: '160px' },
      ],
      expect.anything()
    );
    expect(row.options.animate).toHaveBeenCalledWith(
      [{ translate: '400px 0px' }, { translate: '0px 0px' }],
      expect.anything()
    );
  });

  test('chosen again on the way, it goes on from where it is', () => {
    const { row, near, far } = setUp();
    travel(row, far, near);
    row.fill.style.translate = '-200px 0px';
    row.fill.style.width = '120px';
    row.options.style.translate = '150px 0px';
    const cancel = jest.fn();
    row.fill.getAnimations = () => [{ cancel } as unknown as Animation];
    travel(row, near, far);

    expect(cancel).toHaveBeenCalled();
    expect(row.fill.animate).toHaveBeenLastCalledWith(
      [
        { translate: '300px 0px', width: '120px' },
        { translate: '0px 0px', width: '80px' },
      ],
      expect.anything()
    );
    // jsdom lets a row scroll past its start: 20 + 0 - 160 = -140, from 400, and it was still 150 away.
    expect(row.options.animate).toHaveBeenLastCalledWith(
      [{ translate: `${row.shelf.scrollLeft - 400 + 150}px 0px` }, { translate: '0px 0px' }],
      expect.anything()
    );
  });

  test('a row that is already where it belongs stops', () => {
    const { row, near, far } = setUp();
    row.shelf.scrollLeft = 400;
    const cancel = jest.fn();
    row.options.getAnimations = () => [{ cancel } as unknown as Animation];
    travel(row, far, near);

    expect(cancel).toHaveBeenCalled();
    expect(row.options.animate).not.toHaveBeenCalled();
  });

  test('where all options have room only the fill moves', () => {
    const { row, near, far } = setUp({ room: 1200 });
    travel(row, far, near);

    expect(row.shelf.scrollLeft).toBe(0);
    expect(row.fill.animate).toHaveBeenCalled();
    expect(row.options.animate).not.toHaveBeenCalled();
  });

  test('a page that opens with a category shows it in the middle, without a movement', () => {
    const { row, far } = setUp();
    travel(row, far, null);

    expect(row.shelf.scrollLeft).toBe(400);
    expect(row.fill.animate).not.toHaveBeenCalled();
  });

  test('stands still for somebody who asked for less movement', () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true });
    const { row, near, far } = setUp();
    travel(row, far, near);

    expect(row.shelf.scrollLeft).toBe(400);
    expect(row.fill.animate).not.toHaveBeenCalled();
    expect(row.options.animate).not.toHaveBeenCalled();
  });
});
