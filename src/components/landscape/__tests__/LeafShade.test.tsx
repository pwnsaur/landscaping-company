import LeafShade from '@/components/landscape/LeafShade';
import { render } from '@/utils/test-utils';

let mockPath = '/';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPath,
  useRouter: () => ({}),
}));

describe('LeafShade', () => {
  test.each([
    ['/', false],
    ['/projects', true],
    ['/about', true],
  ])('%s', (path, isShown) => {
    mockPath = path;
    const { container } = render(<LeafShade />);
    expect(Boolean(container.querySelector('[aria-hidden="true"]'))).toBe(isShown);
  });
});
