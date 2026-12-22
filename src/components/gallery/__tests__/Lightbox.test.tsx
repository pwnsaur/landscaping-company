import Lightbox, { type LightboxImage } from '@/components/gallery/Lightbox';
import { fireEvent, render, screen, waitFor } from '@/utils/test-utils';

const images: LightboxImage[] = [1, 2, 3].map((n) => ({
  id: `photo-${n}`,
  src: `https://images.ctfassets.net/photo-${n}.jpg`,
  width: 1920,
  height: 1280,
  alt: `Dārzs — foto ${n} no 3`,
}));

const setup = (startIndex = 1) => {
  const onClosed = jest.fn();
  render(
    <Lightbox images={images} startIndex={startIndex} getThumbnail={() => null} onClosed={onClosed} />
  );
  return { onClosed };
};

const counter = () => screen.getByText(/^\d \/ 3$/);

describe('Lightbox', () => {
  test('is a labelled modal dialog that moves focus to its close button', () => {
    setup();
    expect(screen.getByRole('dialog', { name: 'Projekta attēls' })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Aizvērt attēlu' })).toHaveFocus();
    expect(counter()).toHaveTextContent('2 / 3');
    expect(screen.getByText('Foto 2 no 3')).toBeInTheDocument();
  });

  test('arrows and keys move between photos and stop at the ends', () => {
    setup(1);
    fireEvent.click(screen.getByRole('button', { name: 'Nākamais attēls' }));
    expect(counter()).toHaveTextContent('3 / 3');
    expect(screen.getByRole('button', { name: 'Nākamais attēls' })).toBeDisabled();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(counter()).toHaveTextContent('1 / 3');
    expect(screen.getByRole('button', { name: 'Iepriekšējais attēls' })).toBeDisabled();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(counter()).toHaveTextContent('1 / 3');
  });

  test('only the current photo is exposed to assistive technology', () => {
    setup(0);
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Dārzs — foto 1 no 3' })).toBeInTheDocument();
  });

  test('Escape and the close button close it, reporting the photo shown last', async () => {
    const { onClosed } = setup(1);
    fireEvent.click(screen.getByRole('button', { name: 'Nākamais attēls' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Aizvērt attēlu' }));

    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1));
    expect(onClosed).toHaveBeenCalledWith(2);
  });

  test('adds a history entry so the Back button closes it', async () => {
    const { onClosed } = setup();
    expect(window.history.state).toMatchObject({ photoViewer: true });

    fireEvent(window, new PopStateEvent('popstate'));
    await waitFor(() => expect(onClosed).toHaveBeenCalledWith(1));
  });
});
