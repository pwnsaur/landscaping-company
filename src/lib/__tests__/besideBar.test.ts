import { colourAt, gradientOf, type Stop } from '../besideBar';

const day: Stop[] = [
  { at: 0, rem: 10, colour: 'transparent' },
  { at: 0.5, colour: 'green' },
  { at: 1, rem: -10, colour: 'gold' },
];
const at = (y: number) => colourAt(day, y, 1000, 16, 'cream');

test('the scrollbar takes the colour beside it', () => {
  expect(at(0)).toBe('cream');
  expect(at(330)).toBe('color-mix(in srgb, green 50%, cream)');
  expect(at(500)).toBe('color-mix(in srgb, gold 0%, green)');
  expect(at(999)).toBe('gold');
  expect(colourAt([{ at: 0, colour: 'pine' }], 400, 1000, 16, 'cream')).toBe('pine');
});

test('a background is made of the same stops', () => {
  expect(gradientOf(day)).toBe(
    'linear-gradient(transparent calc(0% + 10rem), green calc(50% + 0rem), gold calc(100% + -10rem))'
  );
});
