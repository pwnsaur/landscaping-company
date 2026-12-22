import { LOCALE_TAGS, type Locale } from '@/i18n/routing';
import {
  PROJECT_CATEGORIES,
  type TypeProject,
  type TypeService,
  type TypeTestimonial,
} from '@/types/contentfulTypes';

/** URL-safe id for a category: "Segumi un celiņi" -> "segumi-un-celini". */
export const categorySlug = (category: string) =>
  category
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export type CategoryOption = { label: string; slug: string; count: number };

/**
 * Categories that have at least one project, in the order of `PROJECT_CATEGORIES`
 * (unknown ones last). `label` turns the Latvian category into display text.
 */
export const getCategoryOptions = (
  projects: TypeProject[],
  label: (category: string) => string = (category) => category
): CategoryOption[] => {
  const counts = new Map<string, number>();

  for (const project of projects) {
    const category = project.fields.category;
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
  }

  const rank = (label: string) => {
    const index = (PROJECT_CATEGORIES as readonly string[]).indexOf(label);
    return index === -1 ? PROJECT_CATEGORIES.length : index;
  };

  return [...counts.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, 'lv'))
    .map(([category, count]) => ({ label: label(category), slug: categorySlug(category), count }));
};

/** Up to `limit` other projects: same category first, then the rest in their original order. */
export const getRelatedProjects = (project: TypeProject, projects: TypeProject[], limit = 3) => {
  const others = projects.filter((item) => item.sys.id !== project.sys.id);
  const category = project.fields.category;

  if (!category) return { projects: others.slice(0, limit), sameCategory: false };

  const same = others.filter((item) => item.fields.category === category);
  const rest = others.filter((item) => item.fields.category !== category);

  return { projects: [...same, ...rest].slice(0, limit), sameCategory: same.length > 0 };
};

/** Linked entries that resolved (unpublished links come back without `fields`). */
export const resolvedLinks = <T extends { fields?: unknown }>(links: ReadonlyArray<T | unknown> | undefined) =>
  (links ?? []).filter(
    (link): link is T => !!link && typeof link === 'object' && 'fields' in link
  );

export const getProjectServices = (project: TypeProject) =>
  resolvedLinks<TypeService>(project.fields.services);

export const getProjectsForService = (serviceId: string, projects: TypeProject[]) =>
  projects.filter((project) =>
    getProjectServices(project).some((service) => service.sys.id === serviceId)
  );

export const getTestimonialsForProject = (projectId: string, testimonials: TypeTestimonial[]) =>
  testimonials.filter((testimonial) => {
    const link = testimonial.fields.project;
    return !!link && link.sys.id === projectId;
  });

export const formatProjectDate = (
  date: string | undefined,
  style: 'year' | 'month' = 'month',
  locale: Locale = 'lv'
) => {
  if (!date) return null;
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return null;
  return style === 'year'
    ? String(parsed.getFullYear())
    : parsed.toLocaleDateString(LOCALE_TAGS[locale].intl, { year: 'numeric', month: 'long' });
};
