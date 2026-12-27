/** What a click says about how a link was pressed: the browser's own event has it, and React's. */
type Press = Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>;

/** Pressed to go there. With a key held, or another button, the link opens somewhere else and this page stays. */
export const isOrdinaryPress = ({ button, metaKey, ctrlKey, shiftKey, altKey }: Press) =>
  button === 0 && !metaKey && !ctrlKey && !shiftKey && !altKey;

/** Pressed like that, the link opens in this tab: not in a new one, and not as a file to keep. */
export const staysInTab = (link: HTMLAnchorElement) =>
  (!link.target || link.target === '_self') && !link.hasAttribute('download');
