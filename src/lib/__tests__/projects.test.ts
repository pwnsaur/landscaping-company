import { createMockProject } from '@/components/__mocks__/mockProject';
import {
  categorySlug,
  formatProjectDate,
  getCategoryOptions,
  getProjectsForService,
  getRelatedProjects,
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

describe('getRelatedProjects', () => {
  test('puts same-category projects first and excludes the current one', () => {
    const related = getRelatedProjects(projects[0], projects, 2);
    expect(related.sameCategory).toBe(true);
    expect(related.projects.map((project) => project.sys.id)).toEqual(['c', 'b']);
  });

  test('falls back to other projects when there is no category', () => {
    const related = getRelatedProjects(projects[3], projects);
    expect(related.sameCategory).toBe(false);
    expect(related.projects.map((project) => project.sys.id)).toEqual(['a', 'b', 'c']);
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
});
