import { yearAt } from '../year';

describe('yearAt', () => {
  const middles = [100, 500, 900, 1300];

  it('is spring before the first passage and winter after the last', () => {
    expect(yearAt(-50, middles)).toBe(0);
    expect(yearAt(2000, middles)).toBe(3);
  });

  it('moves evenly from one passage to the next', () => {
    expect(yearAt(500, middles)).toBe(1);
    expect(yearAt(700, middles)).toBe(1.5);
  });

  it('is spring without passages', () => {
    expect(yearAt(0, [])).toBe(0);
  });
});
