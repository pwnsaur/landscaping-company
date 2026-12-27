import { isOrdinaryPress, staysInTab } from '../linkPress';

test.each<[string, MouseEventInit, boolean]>([
  ['a press', {}, true],
  ['Return on a keyboard, which counts no presses', { detail: 0 }, true],
  ['with ⌘', { metaKey: true }, false],
  ['with Ctrl', { ctrlKey: true }, false],
  ['with Shift', { shiftKey: true }, false],
  ['with Alt', { altKey: true }, false],
  ['the middle button', { button: 1 }, false],
  ['the right button', { button: 2 }, false],
])('%s: whether it goes there', (_, how, isOrdinary) => {
  expect(isOrdinaryPress(new MouseEvent('click', how))).toBe(isOrdinary);
});

test.each<[string, Record<string, string>, boolean]>([
  ['a link', {}, true],
  ['one that names this tab', { target: '_self' }, true],
  ['one for a new tab', { target: '_blank' }, false],
  ['one for a tab with a name', { target: 'map' }, false],
  ['a file to keep', { download: '' }, false],
  ['a file to keep under a name', { download: 'offer.pdf' }, false],
])('%s: whether it stays in this tab', (_, attributes, stays) => {
  const link = document.createElement('a');
  link.href = '/projects';
  for (const [name, value] of Object.entries(attributes)) link.setAttribute(name, value);
  expect(staysInTab(link)).toBe(stays);
});
