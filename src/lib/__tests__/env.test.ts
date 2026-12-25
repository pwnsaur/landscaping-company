import { readEnv } from '../env';

describe('readEnv', () => {
  const before = process.env;
  afterEach(() => {
    process.env = before;
  });

  test.each([
    ['a value', ' value\n', 'value'],
    ['only blanks', '  ', undefined],
    ['nothing', '', undefined],
    ['not even a name', undefined, undefined],
  ])('%s', (_, given, read) => {
    process.env = { ...before, EMAIL_TO: given };
    expect(readEnv('EMAIL_TO')).toBe(read);
  });
});
