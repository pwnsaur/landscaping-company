/** @jest-environment node */
import { createMockAsset } from '@/components/__mocks__/mockAsset';
import { createMockProject } from '@/components/__mocks__/mockProject';

const mockGetEntries = jest.fn();
const mockStore = new Map<string, unknown>();

jest.mock('../contentfulClient', () => ({ getContentfulClient: () => ({ getEntries: mockGetEntries }) }));
/** Keeps what it was given as text, as Next.js does. */
jest.mock('next/cache', () => ({
  unstable_cache:
    (load: (...args: string[]) => Promise<unknown>, key: string[]) =>
    async (...args: string[]) => {
      const name = [...key, ...args].join();
      if (!mockStore.has(name)) mockStore.set(name, JSON.stringify(await load(...args)));
      return JSON.parse(mockStore.get(name) as string);
    },
}));

const env = process.env as Record<string, string | undefined>;
const { NODE_ENV } = env;

const live = async () => {
  env.NODE_ENV = 'production';
  return import('@/lib/contentfulData');
};

beforeEach(() => {
  jest.resetModules();
  mockGetEntries.mockReset();
  mockStore.clear();
});

afterEach(() => {
  env.NODE_ENV = NODE_ENV;
});

const answer = (items: unknown[], total = items.length) => ({ items, total });

test('all pages share one copy of the content, in every language', async () => {
  mockGetEntries.mockResolvedValue(answer([createMockProject()]));
  const { getProjects } = await live();

  for (const locale of ['lv', 'en', 'ru'] as const) expect(await getProjects(locale)).toHaveLength(1);
  expect(mockGetEntries).toHaveBeenCalledTimes(1);
});

test('no project is lost past the 1000 that Contentful gives at a time', async () => {
  const projects = Array.from({ length: 2100 }, (_, id) => createMockProject({ id: String(id) }));
  mockGetEntries.mockImplementation(async ({ skip, limit }) =>
    answer(projects.slice(skip, skip + limit), projects.length)
  );
  const { getProjects } = await live();

  expect((await getProjects()).map(({ sys }) => sys.id)).toEqual(projects.map(({ sys }) => sys.id));
});

test('a project whose text links to itself can be kept, with the names and photos its page shows', async () => {
  const service = { sys: { id: 's' }, fields: { title: 'Bruģis', slug: 'brugis', description: 'long' } };
  const project = createMockProject({ slug: 'darzs', services: [service] });
  const link = { nodeType: 'embedded-entry-block', data: { target: project }, content: [] };
  project.fields.content.content = [link as never];
  mockGetEntries.mockResolvedValue(answer([project]));
  const { getProjectBySlug } = await live();

  const fields = (await getProjectBySlug('darzs'))?.fields;
  expect(mockGetEntries).toHaveBeenCalledWith(expect.objectContaining({ 'fields.slug': 'darzs' }));
  expect(fields?.services).toEqual([{ sys: { id: 's' }, fields: { title: 'Bruģis', slug: 'brugis' } }]);
  expect(fields?.coverImage).toHaveProperty('fields.file.url', createMockAsset().fields.file?.url);
});

test('on the live site a failure is passed on, so that the last good page stays', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockGetEntries.mockRejectedValue(new Error('down'));
  const { getProjects } = await live();

  await expect(getProjects()).rejects.toThrow('down');
});
