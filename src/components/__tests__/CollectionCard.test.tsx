import CollectionCard from '@/components/cards/CollectionCard';
import { carryPhoto } from '@/utils/pageChange/photoTravel';
import { fireEvent, render, screen } from '@/utils/test-utils';

jest.mock('../../utils/pageChange/photoTravel', () => ({ carryPhoto: jest.fn(), movesPages: () => false }));

const isTravelling = () => jest.mocked(carryPhoto).mock.lastCall?.[2] === false;

describe('CollectionCard', () => {
  test.each([
    ['a press', {}, true],
    ['a press for a new tab', { metaKey: true }, false],
    ['a press for a new tab (Windows)', { ctrlKey: true }, false],
    ['a press for a new window', { shiftKey: true }, false],
  ])('%s: whether its photo travels to the next page', (_, keys, travels) => {
    render(
      <CollectionCard href='/projects/darzs' morphName='project-darzs' imageSrc='https://images.ctfassets.net/a.jpg' title='Dārzs' meta='2026' />
    );
    expect(isTravelling()).toBe(false);
    fireEvent.click(screen.getByRole('link'), keys);
    expect(isTravelling()).toBe(travels);
  });
});
