import '@/utils/photoTravel';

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
