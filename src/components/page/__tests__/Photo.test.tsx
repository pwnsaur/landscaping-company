import Photo from '@/components/page/Photo';
import { isReturningVisit } from '@/utils/pageReturn';
import { fireEvent, render, screen } from '@/utils/test-utils';

jest.mock('../../../utils/pageReturn');

const photo = <Photo src='https://images.ctfassets.net/a/b/c/photo.jpg' alt='Dārzs' preset='card' />;

describe('Photo', () => {
  test('leaves it to the browser when to load', () => {
    jest.mocked(isReturningVisit).mockReturnValue(false);
    render(photo);
    expect(screen.getByAltText('Dārzs')).not.toHaveAttribute('loading', 'eager');
  });

  test('is there in the first frame of a page put back by the Back button', () => {
    jest.mocked(isReturningVisit).mockReturnValue(true);
    render(photo);
    const image = screen.getByAltText('Dārzs');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('decoding', 'sync');
  });

  test('shows the file that was already on screen until its own arrives', () => {
    jest.mocked(isReturningVisit).mockReturnValue(false);
    const { unmount } = render(photo);
    const card = screen.getByAltText<HTMLImageElement>('Dārzs');
    expect(card.style.backgroundImage).toBe('');
    Object.defineProperties(card, {
      currentSrc: { value: 'http://localhost/card.avif' },
      naturalWidth: { value: 640 },
    });
    fireEvent.load(card);
    unmount();

    render(photo);
    expect(screen.getByAltText('Dārzs').style.backgroundImage).toContain('http://localhost/card.avif');
  });

  test('lies in a mist only where it is asked for', () => {
    const { container, rerender } = render(photo);
    expect(container.querySelector('img + span')).toBeNull();
    rerender(<Photo src='https://images.ctfassets.net/a/b/c/photo.jpg' alt='Dārzs' preset='card' isSoft />);
    expect(container.querySelector('img + span')).toBeInTheDocument();
  });
});
