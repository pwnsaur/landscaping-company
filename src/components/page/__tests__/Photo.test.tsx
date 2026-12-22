import Photo from '@/components/page/Photo';
import { isReturningVisit } from '@/utils/pageReturn';
import { render, screen } from '@/utils/test-utils';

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
});
