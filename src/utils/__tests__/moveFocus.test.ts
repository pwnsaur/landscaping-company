import { moveFocus } from '../moveFocus';

test('the focus ring shows only to somebody on a keyboard', () => {
  const link = document.body.appendChild(document.createElement('button'));
  const focus = jest.spyOn(link, 'focus');
  const press = (type: string) => window.dispatchEvent(new Event(type));

  moveFocus(link);
  expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: false });
  press('keydown');
  moveFocus(link);
  expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: true });
  press('pointerdown');
  moveFocus(link);
  expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: false });
  expect(link).toHaveFocus();
  link.remove();
  moveFocus(null);
});
