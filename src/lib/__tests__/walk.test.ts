import { walkPlaces } from '@/lib/walk';

test('one alone, two together, taking turns', () => {
  expect(walkPlaces(6)).toEqual(['vista', 'nook', 'lawn', 'clearing', 'terrace', 'corner']);
  expect(walkPlaces(3, { withVistas: false })).toEqual(['clearing', 'nook', 'lawn']);
  expect(walkPlaces(2)).toEqual(['nook', 'lawn']);
  expect(walkPlaces(1, { withVistas: false })).toEqual(['clearing']);
  expect(walkPlaces(0)).toEqual([]);
});

test('every project has a place, and pairs are never split', () => {
  for (let total = 1; total <= 40; total += 1) {
    const places = walkPlaces(total);
    expect(places).toHaveLength(total);
    places.forEach((place, index) => {
      if (place === 'nook') expect(places[index + 1]).toBe('lawn');
      if (place === 'terrace') expect(places[index + 1]).toBe('corner');
    });
  }
});
