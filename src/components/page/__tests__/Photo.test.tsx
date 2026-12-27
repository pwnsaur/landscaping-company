import Photo from '@/components/page/Photo';
import { isReturningVisit } from '@/utils/pageChange/pageReturn';
import { fireEvent, render, screen } from '@/utils/test-utils';

jest.mock('../../../utils/pageChange/pageReturn');

const photo = <Photo src='https://images.ctfassets.net/a/b/c/photo.jpg' alt='Dārzs' preset='card' />;

/** The browser has loaded the photo into its card. */
const load = (image: HTMLElement) => {
  Object.defineProperties(image, {
    currentSrc: { value: 'http://localhost/card.avif' },
    naturalWidth: { value: 640 },
  });
  fireEvent.load(image);
};

describe('Photo', () => {
  test('leaves it to the browser when to load', () => {
    jest.mocked(isReturningVisit).mockReturnValue(false);
    render(photo);
    expect(screen.getByAltText('Dārzs')).not.toHaveAttribute('loading', 'eager');
  });

  test('is there in the first frame of a page put back by the Back button', () => {
    jest.mocked(isReturningVisit).mockReturnValue(false);
    const { unmount } = render(photo);
    load(screen.getByAltText('Dārzs'));
    unmount();

    jest.mocked(isReturningVisit).mockReturnValue(true);
    render(photo);
    const image = screen.getByAltText('Dārzs');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('decoding', 'sync');
  });

  test('is not fetched by the Back button when the visitor never came to it', () => {
    jest.mocked(isReturningVisit).mockReturnValue(true);
    render(<Photo src='https://images.ctfassets.net/a/b/c/further-down.jpg' alt='Terase' preset='card' />);
    expect(screen.getByAltText('Terase')).not.toHaveAttribute('loading', 'eager');
  });

  test('shows the file that was already on screen until its own arrives', () => {
    jest.mocked(isReturningVisit).mockReturnValue(false);
    const other = <Photo src='https://images.ctfassets.net/a/b/c/other.jpg' alt='Dārzs' preset='card' />;
    const { unmount } = render(other);
    const card = screen.getByAltText('Dārzs');
    expect(card.style.backgroundImage).toBe('');
    load(card);
    unmount();

    render(other);
    expect(screen.getByAltText('Dārzs').style.backgroundImage).toContain('http://localhost/card.avif');
  });

  test('asks again for a photo the line dropped, and hides the mark for a broken picture meanwhile', () => {
    jest.mocked(isReturningVisit).mockReturnValue(false);
    render(photo);
    const image = screen.getByAltText('Dārzs');
    const files = image.getAttribute('srcset');
    const ask = jest.fn();
    Object.defineProperty(image, 'srcset', { get: () => files, set: ask });
    fireEvent.error(image);
    expect(image.style.content).toContain('data:image/gif');
    expect(ask).not.toHaveBeenCalled();
    fireEvent(window, new Event('online'));
    expect(ask).toHaveBeenLastCalledWith(files);
    ask.mockClear();
    fireEvent.load(image);
    expect(image.style.content).toBe('');
    fireEvent(window, new Event('online'));
    expect(ask).not.toHaveBeenCalled();
  });

  test('lies in a mist only where it is asked for', () => {
    const { container, rerender } = render(photo);
    expect(container.querySelector('img + span')).toBeNull();
    rerender(<Photo src='https://images.ctfassets.net/a/b/c/photo.jpg' alt='Dārzs' preset='card' isSoft />);
    expect(container.querySelector('img + span')).toBeInTheDocument();
  });
});
