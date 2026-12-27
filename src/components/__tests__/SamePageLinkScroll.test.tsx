import SamePageLinkScroll from '@/components/SamePageLinkScroll';
import { scrollToTop } from '@/utils/scrollToTop';
import { fireEvent, render, screen } from '@/utils/test-utils';

jest.mock('../../utils/scrollToTop', () => ({ scrollToTop: jest.fn() }));

/** Presses a link on `/projects?kategorija=terases`. Returns whether the browser is left to follow it. */
const press = (attributes: Record<string, string>, how: MouseEventInit = {}) => {
  window.history.replaceState(null, '', '/projects?kategorija=terases');
  render(
    <>
      <SamePageLinkScroll />
      <a {...attributes}>
        <span>Projects</span>
      </a>
    </>
  );
  // jsdom can't open pages: after everybody has had a look, the press ends here.
  let isLeft = false;
  window.addEventListener('click', (event) => { isLeft = !event.defaultPrevented; event.preventDefault(); }, { once: true });
  fireEvent.click(screen.getByText('Projects'), how);
  return isLeft;
};

beforeEach(() => jest.clearAllMocks());

const HERE = '/projects?kategorija=terases';

test('a link to the page that is open goes back to its top', () => {
  expect(press({ href: HERE })).toBe(false);
  expect(scrollToTop).toHaveBeenCalledTimes(1);
});

test.each<[string, Record<string, string>, MouseEventInit]>([
  ['to another page', { href: '/about' }, {}],
  ['to the same page with other projects', { href: '/projects' }, {}],
  ['to a place on the page', { href: `${HERE}#main` }, {}],
  ['to the same address on another site', { href: `https://example.com${HERE}` }, {}],
  ['for a new tab', { href: HERE, target: '_blank' }, {}],
  ['to a file', { href: HERE, download: '' }, {}],
  ['pressed with a key held', { href: HERE }, { metaKey: true }],
])('a link %s works as ever', (_, attributes, how) => {
  expect(press(attributes, how)).toBe(true);
  expect(scrollToTop).not.toHaveBeenCalled();
});
