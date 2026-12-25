/** Each test starts with a page that has never asked Google. */
const freshRecaptcha = async () => {
  let fresh: typeof import('@/utils/recaptcha');
  await jest.isolateModulesAsync(async () => {
    fresh = await import('@/utils/recaptcha');
  });
  return fresh!;
};

const script = () => document.head.querySelector<HTMLScriptElement>('script[src*="recaptcha"]');

beforeEach(() => {
  jest.useFakeTimers();
  document.head.replaceChildren();
  delete window.grecaptcha;
});

afterEach(() => jest.useRealTimers());

test('hands over what Google gave the visitor, and loads the script once', async () => {
  const { loadRecaptcha, recaptchaToken } = await freshRecaptcha();
  const execute = jest.fn().mockResolvedValue('token');
  window.grecaptcha = { ready: (run) => run(), execute };

  void loadRecaptcha('key');
  const token = recaptchaToken('key');
  script()?.onload?.(new Event('load'));

  expect(await token).toBe('token');
  expect(execute).toHaveBeenCalledWith('key', { action: 'contact_form_submit' });
  expect(document.head.querySelectorAll('script')).toHaveLength(1);
});

test('is empty when the script is blocked, and the next try asks again', async () => {
  const { recaptchaToken } = await freshRecaptcha();
  const token = recaptchaToken('key');
  script()?.onerror?.(new Event('error'));
  expect(await token).toBe('');
  expect(script()).toBeNull();

  void recaptchaToken('key');
  expect(script()).not.toBeNull();
});

test.each([
  ['never gets ready', { ready: () => {}, execute: jest.fn() }],
  ['never answers', { ready: (run: () => void) => run(), execute: () => new Promise<string>(() => {}) }],
])('is empty after five seconds when Google %s', async (_, grecaptcha) => {
  const { recaptchaToken } = await freshRecaptcha();
  window.grecaptcha = grecaptcha;
  const token = recaptchaToken('key');
  script()?.onload?.(new Event('load'));

  await jest.advanceTimersByTimeAsync(5_000);
  expect(await token).toBe('');
});
