import MobileNav from '@/components/navigation/MobileNav';
import { render } from '@/utils/test-utils';

describe('MobileNav component', () => {
  test('matches the snapshot', () => {
    // Rendered through a Portal into <body>, so snapshot the whole body.
    const { baseElement } = render(
      <MobileNav
        currentPath='/'
        isOpen={false}
        isVisible={true}
        onClose={jest.fn()}
      />
    );
    expect(baseElement).toMatchSnapshot();
  });
});
