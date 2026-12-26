import { askAgain } from '../askAgain';

let isHidden = false;
const look = (hidden: boolean) => {
  isHidden = hidden;
  document.dispatchEvent(new Event('visibilitychange'));
};
const goOnline = () => window.dispatchEvent(new Event('online'));
const HOUR = 3_600_000;
let waiting: ReturnType<typeof askAgain>[] = [];

/** Something that fails every time until `isThere`. */
const lost = () => {
  const file = { asked: 0, isThere: false };
  const again = askAgain(() => {
    file.asked += 1;
    if (file.isThere) again.stop();
    else again.failed();
  });
  waiting.push(again);
  again.failed();
  return { file, again };
};

beforeEach(() => {
  isHidden = false;
  jest.useFakeTimers();
  jest.spyOn(document, 'hidden', 'get').mockImplementation(() => isHidden);
});

afterEach(() => {
  waiting.forEach((again) => again.stop());
  waiting = [];
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('asks after a pause that grows, and no more once it came', () => {
  const { file } = lost();
  jest.advanceTimersByTime(2_000);
  expect(file.asked).toBe(1);
  jest.advanceTimersByTime(3_900);
  expect(file.asked).toBe(1);
  file.isThere = true;
  jest.advanceTimersByTime(HOUR);
  goOnline();
  expect(file.asked).toBe(2);
});

test('asks at once when the device is back on the network', () => {
  const { file } = lost();
  file.isThere = true;
  goOnline();
  expect(file.asked).toBe(1);
});

test('a file that is gone is not asked for for ever', () => {
  const { file } = lost();
  jest.advanceTimersByTime(HOUR);
  expect(file.asked).toBe(6);
  look(true);
  look(false);
  expect(file.asked).toBe(7);
  jest.advanceTimersByTime(HOUR);
  expect(file.asked).toBe(7);
});

test('asks for nothing in a hidden tab, but as soon as it is looked at again', () => {
  const { file } = lost();
  look(true);
  jest.advanceTimersByTime(HOUR);
  goOnline();
  expect(file.asked).toBe(0);
  look(false);
  expect(file.asked).toBe(1);
});

test('leaves nothing behind when it is stopped', () => {
  const { file, again } = lost();
  again.stop();
  jest.advanceTimersByTime(HOUR);
  goOnline();
  look(false);
  expect(file.asked).toBe(0);
  expect(jest.getTimerCount()).toBe(0);
});
