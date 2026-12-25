/** @jest-environment node */
import { revalidatePath } from 'next/cache';
import { NextRequest } from 'next/server';

import { POST } from '@/app/api/revalidate/route';

const mockGetEntries = jest.fn();
const mockAfter = jest.fn();

jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));
jest.mock('next/server', () => ({
  ...jest.requireActual('next/server'),
  after: (task: () => Promise<void>) => mockAfter(task),
}));
jest.mock('../../../../lib/contentfulClient', () => ({
  getContentfulClient: () => ({ getEntries: mockGetEntries }),
}));

const originalEnv = process.env;

const post = (secret: string, body: unknown = {}) =>
  POST(
    new NextRequest('http://localhost/api/revalidate', {
      method: 'POST',
      headers: { 'x-revalidate-secret': secret },
      body: JSON.stringify(body),
    })
  );

beforeEach(() => {
  jest.clearAllMocks();
  process.env = { ...originalEnv, REVALIDATE_SECRET: 'right' };
  mockGetEntries.mockResolvedValue({ items: [] });
});

afterAll(() => {
  process.env = originalEnv;
});

test('refuses a wrong secret', async () => {
  expect((await post('wrong')).status).toBe(401);
  expect(revalidatePath).not.toHaveBeenCalled();
});

test('takes the secret from the header only', async () => {
  const request = new NextRequest('http://localhost/api/revalidate?secret=right', { method: 'POST' });
  expect((await POST(request)).status).toBe(401);
});

test('refuses everything while no secret is set', async () => {
  Reflect.deleteProperty(process.env, 'REVALIDATE_SECRET');
  expect((await post('')).status).toBe(401);
  expect((await post('undefined')).status).toBe(401);
});

test('refreshes the whole site, or one path', async () => {
  expect((await post('right')).status).toBe(200);
  expect(revalidatePath).toHaveBeenLastCalledWith('/', 'layout');

  await post('right', { path: 'projects' });
  expect(revalidatePath).toHaveBeenLastCalledWith('/projects');
});

test('makes the main pages again in every language before anyone asks for them', async () => {
  const opened = jest.spyOn(global, 'fetch').mockImplementation(async () => new Response(''));
  await post('right');
  await mockAfter.mock.calls[0][0]();

  const paths = opened.mock.calls.map(([url]) => new URL(String(url)).pathname);
  expect(paths).toHaveLength(15);
  expect(paths).toEqual(expect.arrayContaining(['/', '/en', '/ru/contacts']));
  opened.mockRestore();
});

test('keeps the current pages when Contentful is not answering', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockGetEntries.mockRejectedValue(new Error('down'));

  expect((await post('right')).status).toBe(503);
  expect(revalidatePath).not.toHaveBeenCalled();
});
