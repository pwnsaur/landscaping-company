/** The last thing pressed was a key. */
let isOnKeyboard = false;

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', () => { isOnKeyboard = true; }, { capture: true, passive: true });
  window.addEventListener('pointerdown', () => { isOnKeyboard = false; }, { capture: true, passive: true });
}

/**
 * Moves the focus from code, without scrolling. The focus ring shows only to somebody on a keyboard:
 * Safari would draw it for a finger as well, because a tap there doesn't focus what it presses.
 */
export const moveFocus = (element: HTMLElement | null | undefined) =>
  element?.focus({ preventScroll: true, focusVisible: isOnKeyboard });
