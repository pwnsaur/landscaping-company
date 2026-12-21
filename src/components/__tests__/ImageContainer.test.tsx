import ImageContainer from '@/components/ImageContainer';
import { fireEvent, render, screen, within } from '@/utils/test-utils';

import { createMockAsset } from '../__mocks__/mockAsset';

const mockMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
};

const mockImage = createMockAsset();
const mockImages = [
  mockImage,
  { ...mockImage, sys: { ...mockImage.sys, id: '2' } },
];

const openFirst = () => fireEvent.click(screen.getByRole('button', { name: /Atvērt attēlu 1 no/ }));
const zoomedImage = () => {
  const dialog = screen.queryByRole('dialog');
  return dialog ? within(dialog).queryByRole('img') : null;
};

describe('ImageContainer component', () => {
  beforeEach(() => {
    mockMatchMedia(true);
  });

  test('matches the snapshot', () => {
    const { asFragment } = render(<ImageContainer images={mockImages} />);
    expect(asFragment()).toMatchSnapshot();
  });

  test('renders images with alt text from the label', () => {
    render(<ImageContainer images={mockImages} label='Dārzs Ādažos' />);
    expect(screen.getByAltText('Dārzs Ādažos — foto 1 no 2')).toBeInTheDocument();
    expect(screen.getByAltText('Dārzs Ādažos — foto 2 no 2')).toBeInTheDocument();
  });

  test('prefers the asset description as alt text', () => {
    const described = {
      ...mockImage,
      fields: { ...mockImage.fields, description: 'Bruģēts celiņš' },
    } as typeof mockImage;
    render(<ImageContainer images={[described]} label='Dārzs' />);
    expect(screen.getByAltText('Bruģēts celiņš')).toBeInTheDocument();
  });

  test('clicking on an image on a hover-capable device zooms it', () => {
    mockMatchMedia(true);
    render(<ImageContainer images={[mockImage]} />);
    openFirst();
    expect(zoomedImage()).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
  });

  test('tapping an image on a touch-only device zooms it too', () => {
    mockMatchMedia(false);
    render(<ImageContainer images={[mockImage]} />);
    openFirst();
    expect(zoomedImage()).toBeInTheDocument();
  });

  test('clicking on the zoomed image closes it', () => {
    mockMatchMedia(true);
    render(<ImageContainer images={[mockImage]} />);
    openFirst();
    fireEvent.click(zoomedImage()!);
    expect(zoomedImage()).toBeInTheDocument();
  });

  test('clicking the explicit close button closes the zoomed view', () => {
    mockMatchMedia(true);
    render(<ImageContainer images={[mockImage]} />);
    openFirst();
    fireEvent.click(screen.getByRole('button', { name: 'Aizvērt attēlu' }));
    expect(zoomedImage()).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });
});
