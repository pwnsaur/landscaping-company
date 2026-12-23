import { widestWord } from '../wordWidth';

describe('widestWord', () => {
  it('finds the widest word of all titles', () => {
    expect(widestWord(['Dārza kopšana', 'Teritorijas labiekārtošana'])).toBe(widestWord(['labiekārtošana']));
  });

  it('is a little more than the real width, never less', () => {
    // Measured in the browser: 6.87em and 8.32em with the tracking of titles.
    expect(widestWord(['labiekārtošana'])).toBeCloseTo(7.35);
    expect(widestWord(['Благоустройство территории'])).toBeCloseTo(8.9);
  });

  it('lets a line break after a hyphen', () => {
    expect(widestWord(['ландшафтно-дизайнерский'])).toBe(widestWord(['дизайнерский']));
  });

  it('has an answer without titles', () => {
    expect(widestWord([])).toBe(1);
  });
});
