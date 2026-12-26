import { iosPart } from '../iosPart';
import { isIos } from '../isIos';
import { whenIdleAfterLoad } from '../whenIdle';

jest.mock('../isIos', () => ({ isIos: jest.fn() }));
jest.mock('../whenIdle', () => ({ whenIdleAfterLoad: jest.fn() }));

const settled = () => new Promise((resolve) => setTimeout(resolve));
const onIphone = (is: boolean) => jest.mocked(isIos).mockReturnValue(is);
/** The browser has nothing better to do now. */
const idle = () => jest.mocked(whenIdleAfterLoad).mock.lastCall![0]();

test('no other browser ever fetches it', async () => {
  onIphone(false);
  const fetchPart = jest.fn(async () => 'part');
  const part = iosPart(fetchPart);
  idle();
  part.load();
  await settled();
  expect(fetchPart).not.toHaveBeenCalled();
  expect(part.get()).toBeUndefined();
});

test('an iPhone fetches it once, when it has time or when it is needed', async () => {
  onIphone(true);
  const fetchPart = jest.fn(async () => 'part');
  const part = iosPart(fetchPart);
  expect(fetchPart).not.toHaveBeenCalled();
  part.load();
  // Not there yet: whoever asks does without.
  expect(part.get()).toBeUndefined();
  idle();
  await settled();
  expect(fetchPart).toHaveBeenCalledTimes(1);
  expect(part.get()).toBe('part');
});

test('without a network it is fetched the next time it is needed', async () => {
  onIphone(true);
  const fetchPart = jest.fn<Promise<string>, []>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('part');
  const part = iosPart(fetchPart);
  part.load();
  await settled();
  expect(part.get()).toBeUndefined();
  part.load();
  await settled();
  expect(part.get()).toBe('part');
});

test('without a network it is fetched by itself when the network is back', async () => {
  onIphone(true);
  const fetchPart = jest.fn<Promise<string>, []>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('part');
  const part = iosPart(fetchPart);
  part.load();
  await settled();
  window.dispatchEvent(new Event('online'));
  await settled();
  expect(part.get()).toBe('part');
});
