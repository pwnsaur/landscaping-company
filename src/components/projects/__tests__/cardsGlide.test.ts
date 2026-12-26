import { glideCards, glidesByItself } from '../cardsGlide';

const { matchMedia, CSS: css } = window;
const onIphone = (width: number) => {
  Object.assign(window, {
    CSS: { supports: (property: string) => property === '-webkit-touch-callout' },
    matchMedia: (query: string) => ({ matches: width < Number(/width < (\d+)px/.exec(query)?.[1]) }),
  });
};
afterEach(() => Object.assign(window, { matchMedia, CSS: css }));

test('cards move by themselves on iPhones only', () => {
  expect(glidesByItself()).toBe(false);
  onIphone(430);
  expect(glidesByItself()).toBe(true);
  // In a wide window cards have other shapes, and Safari has no bar at the bottom.
  onIphone(1024);
  expect(glidesByItself()).toBe(false);
});

type Moves = { frames: Keyframe[]; land: () => void; cancel: jest.Mock };
let moves: Map<Element, Moves>;

beforeEach(() => {
  moves = new Map();
  Element.prototype.animate = function (this: Element, frames) {
    let land = () => {};
    const finished = new Promise<void>((resolve) => (land = resolve));
    const cancel = jest.fn();
    moves.set(this, { frames: frames as Keyframe[], land, cancel });
    return { finished, cancel } as unknown as Animation;
  };
});
afterEach(() => Reflect.deleteProperty(Element.prototype, 'animate'));

/** The filter hides cards with a rule, and one that dissolves is shown in spite of it. */
const isAway = ({ hidden, style }: HTMLElement) => hidden && style.display !== 'block';

/** One card under the other, 400 px each, then the end of the page. Hidden ones take no room. */
const setUp = () => {
  document.body.innerHTML = `<main><div id="scope">
    <a data-category="pond"></a><a data-category="terrace"></a><a data-category="pond"></a>
  </div><section></section></main>`;
  const scope = document.getElementById('scope')!;
  const cards = [...scope.children] as HTMLElement[];
  const end = document.querySelector('section')!;
  const all = [...cards, end];
  for (const element of all) {
    element.style.opacity = '1';
    element.getBoundingClientRect = () => {
      if (isAway(element)) return new DOMRect();
      if (element.style.position === 'absolute') return new DOMRect(0, 0, 400, 400);
      const above = all.slice(0, all.indexOf(element)).filter((other) => !isAway(other) && other.style.position !== 'absolute');
      return new DOMRect(0, above.length * 400, 400, 400);
    };
  }
  const show = (category?: string) =>
    glideCards(scope, () => cards.forEach((card) => (card.hidden = !!category && card.dataset.category !== category)));
  return { cards, end, show };
};

// jsdom has no DOMRect.
beforeAll(() => {
  globalThis.DOMRect ??= class {
    constructor(public left = 0, public top = 0, public width = 0, public height = 0) {}
    get right() { return this.left + this.width; }
    get bottom() { return this.top + this.height; }
  } as unknown as typeof DOMRect;
});

test('cards that stay glide to their new place, and the others dissolve where they stood', async () => {
  const { cards: [first, second, third], end, show } = setUp();
  show('terrace');

  expect(moves.get(second!)!.frames).toEqual([{ translate: '0px 400px', scale: 1, opacity: 1, offset: 0 }]);
  expect(moves.get(first!)!.frames.at(-1)).toEqual({ opacity: 0 });
  expect(first).toHaveStyle({ display: 'block', position: 'absolute' });
  // Below the screen nobody sees it go.
  expect(moves.has(third!)).toBe(false);
  // The end of the page comes into view with them.
  expect(moves.get(end)!.frames).toEqual([{ opacity: 0, offset: 0 }]);

  moves.forEach(({ land }) => land());
  await new Promise((resolve) => setTimeout(resolve));
  expect(isAway(first!)).toBe(true);
  expect(first!.style.position).toBe('');
});

test('chosen again on the way, nothing of the first choice is left behind', () => {
  const { cards, show } = setUp();
  show('terrace');
  const under = [...moves.values()];
  show();

  under.forEach(({ cancel }) => expect(cancel).toHaveBeenCalled());
  cards.forEach(({ style }) => expect([style.display, style.position]).toEqual(['', '']));
  expect(document.querySelector('main')!.children).toHaveLength(2);
});
