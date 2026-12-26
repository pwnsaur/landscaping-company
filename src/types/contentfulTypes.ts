import type { Entry, EntryFieldTypes, EntrySkeletonType } from 'contentful';

/**
 * Content model mirror. Keep in sync with Contentful (space d0htnyx1pfqm, `master`);
 * the README "Content model" section describes what each field is for.
 */

/** Allowed `project.category` values, in display order. Same list as the Contentful validation. */
export const PROJECT_CATEGORIES = [
  'Privātie dārzi',
  'Terases un atpūtas zonas',
  'Segumi un celiņi',
  'Apstādījumi',
  'Uzņēmumu teritorijas',
  'Publiskās teritorijas',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export interface TypeProjectFields {
  title: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  content: EntryFieldTypes.RichText;
  excerpt?: EntryFieldTypes.Symbol;
  coverImage: EntryFieldTypes.AssetLink;
  date: EntryFieldTypes.Date;
  images?: EntryFieldTypes.Array<EntryFieldTypes.AssetLink>;
  category?: EntryFieldTypes.Symbol<ProjectCategory>;
  services?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<TypeServiceSkeleton>>;
}

export type TypeProjectSkeleton = EntrySkeletonType<TypeProjectFields, 'project'>;
export type TypeProject = Entry<TypeProjectSkeleton, undefined>;
/** A project as lists and cards get it, without what only its own page shows. */
export type ListedProject = Omit<TypeProject, 'fields'> & {
  fields: Omit<TypeProject['fields'], 'content' | 'excerpt' | 'images'>;
};

export interface TypeServiceFields {
  title: EntryFieldTypes.Symbol;
  slug: EntryFieldTypes.Symbol;
  description: EntryFieldTypes.RichText;
  excerpt?: EntryFieldTypes.Symbol;
  coverImage: EntryFieldTypes.AssetLink;
  /** Position in the services list (1 = first). */
  order?: EntryFieldTypes.Integer;
}

export type TypeServiceSkeleton = EntrySkeletonType<TypeServiceFields, 'service'>;
export type TypeService = Entry<TypeServiceSkeleton, undefined>;

export interface TypeTestimonialFields {
  quote: EntryFieldTypes.Text;
  author: EntryFieldTypes.Symbol;
  /** Short line under the name, e.g. "Privātmāja · Ādaži". */
  context?: EntryFieldTypes.Symbol;
  project?: EntryFieldTypes.EntryLink<TypeProjectSkeleton>;
}

export type TypeTestimonialSkeleton = EntrySkeletonType<TypeTestimonialFields, 'testimonial'>;
export type TypeTestimonial = Entry<TypeTestimonialSkeleton, undefined>;

/** Single entry with the business's contact details. Empty fields are hidden on the site. */
export interface TypeSiteSettingsFields {
  title: EntryFieldTypes.Symbol;
  phone?: EntryFieldTypes.Symbol;
  email?: EntryFieldTypes.Symbol;
  address?: EntryFieldTypes.Symbol;
  serviceArea?: EntryFieldTypes.Symbol;
  hours?: EntryFieldTypes.Symbol;
  /** Not shown: the company has no social media (December 2026). */
  facebook?: EntryFieldTypes.Symbol;
  instagram?: EntryFieldTypes.Symbol;
  /** Photo on the About page. */
  /** Still in Contentful, no longer shown: the About page has a drawn scene. */
  aboutImage?: EntryFieldTypes.AssetLink;
}

export type TypeSiteSettingsSkeleton = EntrySkeletonType<TypeSiteSettingsFields, 'siteSettings'>;
export type TypeSiteSettings = Entry<TypeSiteSettingsSkeleton, undefined>;
