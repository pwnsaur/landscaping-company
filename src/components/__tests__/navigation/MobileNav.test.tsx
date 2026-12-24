import { createDrawerMovement } from '@/components/navigation/drawerMovement';
import MobileNav from '@/components/navigation/MobileNav';
import { render, screen } from '@/utils/test-utils';

describe('MobileNav component', () => {
  const movement = createDrawerMovement(jest.fn());

  test('matches the snapshot', () => {
    // Rendered through a Portal into <body>, so snapshot the whole body.
    const { baseElement } = render(
      <MobileNav
        currentPath='/'
        isOpen={false}
        isVisible={true}
        movement={movement}
        onClose={jest.fn()}
      />
    );
    expect(baseElement).toMatchSnapshot();
  });

  test('is a dialog, so a screen reader stays in it instead of reading the page behind', () => {
    render(<MobileNav currentPath='/' isOpen isVisible movement={movement} onClose={jest.fn()} />);

    const menu = screen.getByRole('dialog', { name: 'Izvēlne' });
    expect(menu).toHaveAttribute('aria-modal', 'true');
    expect(menu).toHaveFocus();
    expect(menu.querySelector('nav')).toHaveTextContent('Pakalpojumi');
  });
});
