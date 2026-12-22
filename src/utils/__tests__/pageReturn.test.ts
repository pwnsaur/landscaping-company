import { isRestoringPage, isReturningVisit, keepPage, notePage } from '../pageReturn';

const goBackTo = (path: string) => {
  window.history.replaceState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};
const root = document.documentElement;

describe('pageReturn', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.history.replaceState(null, '', '/projects/a');
    notePage();
  });
  afterEach(() => {
    jest.runAllTimers();
    window.dispatchEvent(new Event('pointerdown'));
    jest.useRealTimers();
  });

  test('a page that is put back holds still for a moment', () => {
    goBackTo('/projects');
    expect(isReturningVisit()).toBe(true);
    expect(isRestoringPage()).toBe(true);
    expect(root).toHaveAttribute('data-restoring');

    jest.runAllTimers();
    expect(isRestoringPage()).toBe(false);
    expect(root).not.toHaveAttribute('data-restoring');
  });

  test('the next press starts something new', () => {
    goBackTo('/projects');
    window.dispatchEvent(new Event('pointerdown'));
    expect(isReturningVisit()).toBe(false);
  });

  test('the same page in another language stands still too', () => {
    keepPage();
    expect(isReturningVisit()).toBe(true);
    expect(isRestoringPage()).toBe(false);
  });

  test('a step back on the same page (closing the photo viewer) is not a return', () => {
    goBackTo('/projects/a');
    expect(isReturningVisit()).toBe(false);
    expect(root).not.toHaveAttribute('data-restoring');
  });
});
