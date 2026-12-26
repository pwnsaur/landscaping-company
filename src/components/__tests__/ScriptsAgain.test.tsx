import { renderToString } from 'react-dom/server';

import ScriptsAgain from '@/components/ScriptsAgain';
import { render } from '@/utils/test-utils';

const CHUNK = '/_next/static/chunks/a.js?dpl=1';
const asked = () => [...document.head.querySelectorAll('script')];

/** A script of the page that could not be fetched. */
const lose = (attributes: Record<string, string>) => {
  const script = document.createElement('script');
  Object.entries(attributes).forEach(([name, value]) => script.setAttribute(name, value));
  // Not fetched by jsdom, so the test says when it fails.
  document.body.append(script);
  const heard = jest.fn();
  script.addEventListener('error', heard);
  script.dispatchEvent(new Event('error'));
  return heard;
};

beforeAll(() => {
  jest.useFakeTimers();
  // As the browser runs it from the page's HTML.
  const { innerHTML } = new DOMParser().parseFromString(renderToString(<ScriptsAgain />), 'text/html').scripts[0]!;
  window.eval(innerHTML);
});

afterEach(() => {
  jest.clearAllTimers();
  document.querySelectorAll('script').forEach((script) => script.remove());
});

afterAll(() => jest.useRealTimers());

test('a script the line dropped is asked for again, by the same address', () => {
  const heard = lose({ src: CHUNK, async: '' });
  // Or React would show the error page instead of the page.
  expect(heard).not.toHaveBeenCalled();
  expect(asked()).toHaveLength(0);
  jest.advanceTimersByTime(1_000);
  expect(asked().map((script) => script.getAttribute('src'))).toEqual([CHUNK]);
});

test('one that never comes is asked for twelve times', () => {
  lose({ src: CHUNK, async: '' });
  for (let times = 0; times < 20; times += 1) {
    jest.advanceTimersByTime(100_000);
    asked().at(-1)!.dispatchEvent(new Event('error'));
  }
  expect(asked()).toHaveLength(12);
});

test('leaves alone what others look after', () => {
  expect(lose({ src: CHUNK })).toHaveBeenCalled();
  lose({ src: 'https://www.google.com/recaptcha/api.js', async: '' });
  window.dispatchEvent(new Event('error'));
  jest.advanceTimersByTime(100_000);
  expect(asked()).toHaveLength(0);
});

test('is only in the HTML from the server', () => {
  expect(render(<ScriptsAgain />).container).toBeEmptyDOMElement();
});
