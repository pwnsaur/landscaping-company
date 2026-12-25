import { createMockProject } from '@/components/__mocks__/mockProject';
import {
  categorySlug,
  formatProjectDate,
  getCategoryOptions,
  getProjectsForService,
  getNextProject,
  getTestimonialsForProject,
} from '@/lib/projects';
import type { TypeTestimonial } from '@/types/contentfulTypes';

const serviceLink = (id: string, resolved = true) =>
  resolved
    ? { sys: { id, type: 'Entry' }, fields: { title: `Service ${id}`, slug: `service-${id}` } }
    : { sys: { id, type: 'Link', linkType: 'Entry' } };

const projects = [
  createMockProject({ id: 'a', slug: 'a', category: 'Apstādījumi', services: [serviceLink('s1')] }),
  createMockProject({ id: 'b', slug: 'b', category: 'Privātie dārzi', services: [serviceLink('s2')] }),
  createMockProject({ id: 'c', slug: 'c', category: 'Apstādījumi', services: [serviceLink('s1', false)] }),
  createMockProject({ id: 'd', slug: 'd' }),
];

describe('categorySlug', () => {
  test('strips Latvian diacritics and spaces', () => {
    expect(categorySlug('Segumi un celiņi')).toBe('segumi-un-celini');
    expect(categorySlug('Publiskās teritorijas')).toBe('publiskas-teritorijas');
  });
});

describe('getCategoryOptions', () => {
  test('counts projects per category in the configured order', () => {
    expect(getCategoryOptions(projects)).toEqual([
      { label: 'Privātie dārzi', slug: 'privatie-darzi', count: 1 },
      { label: 'Apstādījumi', slug: 'apstadijumi', count: 2 },
    ]);
  });
});

describe('getNextProject', () => {
  it('goes through all projects and starts again after the last', () => {
    expect(getNextProject(projects[0], projects)).toBe(projects[1]);
    expect(getNextProject(projects[projects.length - 1], projects)).toBe(projects[0]);
  });

  it('has nothing to offer when there is only one', () => {
    expect(getNextProject(projects[0], [projects[0]])).toBeUndefined();
  });
});

describe('getProjectsForService', () => {
  test('matches only resolved service links', () => {
    expect(getProjectsForService('s1', projects).map((project) => project.sys.id)).toEqual(['a']);
  });
});

describe('getTestimonialsForProject', () => {
  test('returns testimonials linked to the project', () => {
    const testimonials = [
      { sys: { id: 't1' }, fields: { quote: 'q', author: 'x', project: { sys: { id: 'a' } } } },
      { sys: { id: 't2' }, fields: { quote: 'q', author: 'y' } },
    ] as unknown as TypeTestimonial[];

    expect(getTestimonialsForProject('a', testimonials).map((item) => item.sys.id)).toEqual(['t1']);
  });
});

describe('formatProjectDate', () => {
  test('formats a year and ignores bad input', () => {
    expect(formatProjectDate('2023-03-01', 'year')).toBe('2023');
    expect(formatProjectDate(undefined)).toBeNull();
    expect(formatProjectDate('not a date')).toBeNull();
  });

  test('writes the month out in every language, as it was in Latvia', () => {
    expect(formatProjectDate('2026-06-01')).toBe('2026.\u00a0gada\u00a0jūnijs');
    expect(formatProjectDate('2026-06-01', 'month', 'en')).toBe('June\u00a02026');
    expect(formatProjectDate('2026-06-01', 'month', 'ru')).toBe('июнь\u00a02026\u00a0г.');
    // Still December by the clock of a server in another country.
    expect(formatProjectDate('2025-12-31T23:30:00Z', 'year')).toBe('2026');
  });
});
