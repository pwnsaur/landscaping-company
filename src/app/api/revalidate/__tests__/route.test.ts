/** @jest-environment node */
import { revalidatePath } from 'next/cache';
import { NextRequest } from 'next/server';

import { POST } from '@/app/api/revalidate/route';

const mockGetEntries = jest.fn();

jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));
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

test('refreshes the whole site, or one path', async () => {
  expect((await post('right')).status).toBe(200);
  expect(revalidatePath).toHaveBeenLastCalledWith('/', 'layout');

  await post('right', { path: 'projects' });
  expect(revalidatePath).toHaveBeenLastCalledWith('/projects');
});

test('keeps the current pages when Contentful is not answering', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockGetEntries.mockRejectedValue(new Error('down'));

  expect((await post('right')).status).toBe(503);
  expect(revalidatePath).not.toHaveBeenCalled();
});
