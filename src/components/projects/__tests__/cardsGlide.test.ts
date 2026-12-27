import { setUpAnimations } from '@/utils/__mocks__/animations';

import { glideCards } from '../cardsGlide';

const running = setUpAnimations();
const movesOf = (element?: Element) => running.findLast((move) => move.element === element);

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

test('cards that stay glide to their new place, and the others dissolve where they stood', async () => {
  const { cards: [first, second, third], end, show } = setUp();
  show('terrace');

  expect(movesOf(second)!.frames).toEqual([{ translate: '0px 400px', scale: 1, opacity: 1, offset: 0 }]);
  expect(movesOf(first)!.frames.at(-1)).toEqual({ opacity: 0 });
  expect(first).toHaveStyle({ display: 'block', position: 'absolute' });
  // Below the screen nobody sees it go.
  expect(movesOf(third)).toBeUndefined();
  // The end of the page comes into view with them.
  expect(movesOf(end)!.frames).toEqual([{ opacity: 0, offset: 0 }]);

  running.forEach(({ land }) => land());
  await new Promise((resolve) => setTimeout(resolve));
  expect(isAway(first!)).toBe(true);
  expect(first!.style.position).toBe('');
});

test('chosen again on the way, nothing of the first choice is left behind', () => {
  const { cards, show } = setUp();
  show('terrace');
  const under = [...running];
  show();

  under.forEach(({ cancel }) => expect(cancel).toHaveBeenCalled());
  cards.forEach(({ style }) => expect([style.display, style.position]).toEqual(['', '']));
  expect(document.querySelector('main')!.children).toHaveLength(2);
});
