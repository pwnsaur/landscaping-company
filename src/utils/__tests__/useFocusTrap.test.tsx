import { useRef } from 'react';

import useFocusTrap from '@/utils/hooks/useFocusTrap';
import { fireEvent, render, screen } from '@/utils/test-utils';

type DrawerProps = {
  isOpen?: boolean;
  onEscape?: () => void;
  children?: React.ReactNode;
};

const Drawer = ({ isOpen = true, onEscape, children }: DrawerProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, isOpen, onEscape);

  return (
    <>
      <button>Behind</button>
      <div ref={ref}>{children}</div>
    </>
  );
};

const CONTROLS = (
  <>
    <button disabled>Not now</button>
    <a href='#first'>First</a>
    <button>Middle</button>
    <span tabIndex={-1}>Only for scripts</span>
    <input aria-label='Last' />
    <button disabled>Not now either</button>
  </>
);

const first = () => screen.getByRole('link', { name: 'First' });
const middle = () => screen.getByRole('button', { name: 'Middle' });
const last = () => screen.getByRole('textbox', { name: 'Last' });
const behind = () => screen.getByRole('button', { name: 'Behind' });

/** Presses Tab where the focus is. Returns whether the browser is left to move the focus itself (jsdom never does). */
const tab = ({ shiftKey = false } = {}) => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Tab', shiftKey });

describe('useFocusTrap', () => {
  it('goes from the last control to the first, past what is disabled', () => {
    render(<Drawer>{CONTROLS}</Drawer>);
    last().focus();

    expect(tab()).toBe(false);
    expect(first()).toHaveFocus();
  });

  it('goes back from the first control to the last', () => {
    render(<Drawer>{CONTROLS}</Drawer>);
    first().focus();

    expect(tab({ shiftKey: true })).toBe(false);
    expect(last()).toHaveFocus();
  });

  it('leaves every other step to the browser', () => {
    render(<Drawer>{CONTROLS}</Drawer>);

    first().focus();
    expect(tab()).toBe(true);
    middle().focus();
    expect(tab()).toBe(true);
    expect(tab({ shiftKey: true })).toBe(true);
    last().focus();
    expect(tab({ shiftKey: true })).toBe(true);
    expect(last()).toHaveFocus();
  });

  it('brings the focus in from the page behind', () => {
    render(<Drawer>{CONTROLS}</Drawer>);

    behind().focus();
    expect(tab()).toBe(false);
    expect(first()).toHaveFocus();

    behind().focus();
    expect(tab({ shiftKey: true })).toBe(false);
    expect(last()).toHaveFocus();
  });

  it('counts the controls that are there at that moment', () => {
    const { rerender } = render(<Drawer>{CONTROLS}</Drawer>);
    rerender(
      <Drawer>
        {CONTROLS}
        <button>New</button>
      </Drawer>
    );

    last().focus();
    expect(tab()).toBe(true);
    screen.getByRole('button', { name: 'New' }).focus();
    expect(tab()).toBe(false);
    expect(first()).toHaveFocus();
  });

  it('keeps the focus where it is when there is nothing to go to', () => {
    render(<Drawer>Only words</Drawer>);
    behind().focus();

    expect(tab()).toBe(false);
    expect(behind()).toHaveFocus();
  });

  it('answers Escape, and no other key', () => {
    const onEscape = jest.fn();
    render(<Drawer onEscape={onEscape}>{CONTROLS}</Drawer>);

    expect(fireEvent.keyDown(document.body, { key: 'Enter' })).toBe(true);
    expect(onEscape).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it('lets go when it closes or leaves the page', () => {
    const onEscape = jest.fn();
    const { rerender, unmount } = render(<Drawer isOpen={false} onEscape={onEscape}>{CONTROLS}</Drawer>);
    const isFree = () => {
      last().focus();
      fireEvent.keyDown(document.body, { key: 'Escape' });
      return tab() && onEscape.mock.calls.length === 0;
    };

    expect(isFree()).toBe(true);
    rerender(<Drawer onEscape={onEscape}>{CONTROLS}</Drawer>);
    last().focus();
    expect(tab()).toBe(false);
    rerender(<Drawer isOpen={false} onEscape={onEscape}>{CONTROLS}</Drawer>);
    expect(isFree()).toBe(true);

    rerender(<Drawer onEscape={onEscape}>{CONTROLS}</Drawer>);
    unmount();
    expect(tab()).toBe(true);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onEscape).not.toHaveBeenCalled();
  });
});
