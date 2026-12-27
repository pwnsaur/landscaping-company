type Evening = typeof import('../evening');
type PageReturn = typeof import('../pageChange/pageReturn');

let evening: Evening;
let pageReturn: PageReturn;

beforeEach(() => {
  jest.resetModules();
  pageReturn = jest.requireActual<PageReturn>('../pageChange/pageReturn');
  evening = jest.requireActual<Evening>('../evening');
});

test('each new page is an hour later, up to the last hour', () => {
  const pages = ['/', '/services', '/projects', '/about', '/contacts', '/projects/a'];
  expect(pages.map(evening.hourOn)).toEqual([0, 1, 2, 3, 4, evening.LAST_HOUR]);
});

test('asking twice, or opening a page again, does not move the evening on', () => {
  evening.hourOn('/');
  evening.hourOn('/services');
  expect(evening.hourOn('/services')).toBe(1);
  // It doesn't go back either: the first page is now as late as the last one.
  expect(evening.hourOn('/')).toBe(1);
});

test('a page that is put back keeps its hour', () => {
  const open = (path: string) => {
    const hour = evening.hourOn(path);
    window.history.pushState(null, '', path);
    pageReturn.notePage();
    evening.noteHour(hour);
    return window.history.state as unknown;
  };
  const first = open('/');
  open('/services');
  const second = open('/');

  // Home is in the history twice, and each time as it was left.
  pageReturn.keepPage();
  window.history.replaceState(second, '');
  expect(evening.hourOn('/')).toBe(1);
  window.history.replaceState(first, '');
  expect(evening.hourOn('/')).toBe(0);
});
