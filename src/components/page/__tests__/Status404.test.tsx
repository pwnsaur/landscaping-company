import { PassThrough } from 'node:stream';
import { text } from 'node:stream/consumers';
import { setImmediate } from 'node:timers';

import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToPipeableStream } from 'react-dom/server.node';

import Status404 from '../Status404';

// The browser has none, and React's server asks for it.
globalThis.setImmediate ??= setImmediate;

const page = (
  <main>
    <Status404 />
    <h1>Nothing grows here yet</h1>
  </main>
);

/** What the server makes of the page, and what went wrong meanwhile. */
const onServer = async () => {
  const thrown: unknown[] = [];
  const html = new PassThrough();
  const { pipe } = renderToPipeableStream(page, {
    onError: (error) => void thrown.push(error),
    onAllReady: () => pipe(html),
  });
  return { html: await text(html), thrown };
};

test('the page is a 404 and still arrives with its words', async () => {
  const { html, thrown } = await onServer();

  expect(html).toContain('<h1>Nothing grows here yet</h1>');
  // Next takes the status of the answer from this.
  expect(thrown).toEqual([expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })]);
});

test('the browser takes the page over as it is and reports nothing', async () => {
  const place = document.createElement('div');
  place.innerHTML = (await onServer()).html;
  const title = place.querySelector('h1');
  const reported = jest.fn();

  await act(async () => void hydrateRoot(place, page, { onRecoverableError: reported, onUncaughtError: reported }));

  expect(place.querySelector('h1')).toBe(title);
  expect(place.textContent).toBe('Nothing grows here yet');
  expect(reported).not.toHaveBeenCalled();
});
