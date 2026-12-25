import { createDrawerMovement } from '@/components/navigation/drawerMovement';
import MobileNav from '@/components/navigation/MobileNav';
import { fireEvent, render, screen } from '@/utils/test-utils';

describe('MobileNav component', () => {
  const movement = createDrawerMovement(jest.fn());

  test('waits beside the screen while it is closed, and says which page is open', () => {
    render(<MobileNav currentPath='/projects/a-garden' isOpen={false} isVisible movement={movement} onClose={jest.fn()} />);

    expect(screen.getByTestId('mobile-nav').style.transform).toBe('translateX(-100%)');
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Sākums',
      'Pakalpojumi',
      'Projekti',
      'Par mums',
      'Kontakti',
    ]);
    // A page inside a section belongs to it.
    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Projekti');
  });

  test('closes with its button', () => {
    const onClose = jest.fn();
    render(<MobileNav currentPath='/' isOpen isVisible movement={movement} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Aizvērt izvēlni' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('is a dialog, so a screen reader stays in it instead of reading the page behind', () => {
    render(<MobileNav currentPath='/' isOpen isVisible movement={movement} onClose={jest.fn()} />);

    const menu = screen.getByRole('dialog', { name: 'Izvēlne' });
    expect(menu).toHaveAttribute('aria-modal', 'true');
    expect(menu).toHaveFocus();
    expect(menu.querySelector('nav')).toHaveTextContent('Pakalpojumi');
  });
});
