import { keepPage, notePage } from '@/utils/pageChange/pageReturn';

import { type Planted, plantedIn, rememberPlanted } from '../planted';

const flower = (seed: number): Planted => ({ kind: 'daisy', x: 0.5, height: 0.4, seed });

describe('planted flowers', () => {
  beforeEach(notePage);

  test('stay in the scene they were planted in', () => {
    rememberPlanted('hero', flower(1));

    expect(plantedIn('hero')).toEqual([flower(1)]);
    expect(plantedIn('footer')).toEqual([]);
  });

  test('stay when the language changes and are gone on the next visit', () => {
    rememberPlanted('hero', flower(1));
    keepPage();
    notePage();
    expect(plantedIn('hero')).toHaveLength(1);

    window.dispatchEvent(new Event('pointerdown'));
    notePage();
    expect(plantedIn('hero')).toEqual([]);
  });

  test('the oldest makes room after 40', () => {
    for (let seed = 1; seed <= 45; seed += 1) rememberPlanted('footer', flower(seed));

    expect(plantedIn('footer')).toHaveLength(40);
    expect(plantedIn('footer')[0]).toEqual(flower(6));
  });
});
