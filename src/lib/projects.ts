import { LOCALE_TAGS, type Locale } from '@/i18n/routing';
import {
  PROJECT_CATEGORIES,
  type ListedProject,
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
  projects: ListedProject[],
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

/** The one after this in the order of the projects page, and after the last the first again: a walk through all of them. */
export const getNextProject = (project: ListedProject, projects: ListedProject[]) => {
  const index = projects.findIndex((item) => item.sys.id === project.sys.id);
  const next = projects[(index + 1) % projects.length];
  return next && next.sys.id !== project.sys.id ? next : undefined;
};

/** Linked entries that resolved (unpublished links come back without `fields`). */
export const resolvedLinks = <T extends { fields?: unknown }>(links: ReadonlyArray<T | unknown> | undefined) =>
  (links ?? []).filter(
    (link): link is T => !!link && typeof link === 'object' && 'fields' in link
  );

export const getProjectServices = (project: ListedProject) =>
  resolvedLinks<TypeService>(project.fields.services);

export const getProjectsForService = (serviceId: string, projects: ListedProject[]) =>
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
  const inLatvia = (parts: Intl.DateTimeFormatOptions) =>
    parsed.toLocaleDateString(LOCALE_TAGS[locale].intl, { ...parts, timeZone: 'Europe/Riga' });

  if (style === 'year') return inLatvia({ year: 'numeric' }).replace(/\D/g, '');

  return (
    inLatvia({ year: 'numeric', month: 'long' })
      // Latvian comes as "2026. g. jūnijs".
      .replace(/ g\. /, ' gada ')
      // One thing: a line never ends between the month and the year.
      .replaceAll(' ', '\u00a0')
  );
};
