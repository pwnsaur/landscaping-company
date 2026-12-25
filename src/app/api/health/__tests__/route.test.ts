/** @jest-environment node */
const mockVerify = jest.fn();
const mockGetEntries = jest.fn();

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: { createTransport: () => ({ verify: mockVerify }) },
}));
jest.mock('../../../../lib/contentfulClient', () => ({
  getContentfulClient: () => ({ getEntries: mockGetEntries }),
}));

const originalEnv = process.env;

/** A fresh copy of the route each time: it remembers its last answer. */
const freshRoute = async () => {
  let route: typeof import('@/app/api/health/route');
  await jest.isolateModulesAsync(async () => {
    route = await import('@/app/api/health/route');
  });
  return route!;
};

const google = (answer: unknown) =>
  jest.spyOn(global, 'fetch').mockImplementation(async () => new Response(JSON.stringify(answer)));

beforeEach(() => {
  process.env = {
    ...originalEnv,
    GOOGLE_RECAPTCHA_SECRET_KEY: 'secret',
    EMAIL_SERVICE: 'gmail',
    EMAIL_ADDRESS: 'owner@example.com',
    EMAIL_PASSWORD: 'app password',
  };
  mockVerify.mockReset().mockResolvedValue(true);
  mockGetEntries.mockReset().mockResolvedValue({ items: [] });
  google({ success: false, 'error-codes': ['invalid-input-response'] });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
});

afterAll(() => {
  process.env = originalEnv;
});

test('all is well', async () => {
  const response = await (await freshRoute()).GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ mail: true, spamCheck: true, content: true });
});

test.each([
  ['the mailbox refuses the password', 'mail', () => mockVerify.mockRejectedValue(new Error('EAUTH owner@example.com'))],
  ['the mail password is missing', 'mail', () => (process.env.EMAIL_PASSWORD = '')],
  ['the reCAPTCHA secret is wrong', 'spamCheck', () => google({ 'error-codes': ['invalid-input-secret'] })],
  ['Contentful does not answer', 'content', () => mockGetEntries.mockRejectedValue(new Error('401'))],
])('names what is broken and nothing more: %s', async (_, name, breakIt) => {
  breakIt();
  const response = await (await freshRoute()).GET();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ mail: true, spamCheck: true, content: true, [name]: false });
});

test('signs in to the mailbox once a minute at most', async () => {
  jest.useFakeTimers({ now: 0 });
  const { GET } = await freshRoute();
  await Promise.all([GET(), GET()]);
  jest.setSystemTime(59_000);
  await GET();
  expect(mockVerify).toHaveBeenCalledTimes(1);

  jest.setSystemTime(61_000);
  await GET();
  expect(mockVerify).toHaveBeenCalledTimes(2);
});
