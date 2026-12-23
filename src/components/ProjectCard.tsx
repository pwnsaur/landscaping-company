import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import CollectionCard, { type CardSize } from '@/components/cards/CollectionCard';
import { localizeCategory } from '@/i18n/categories';
import { formatProjectDate } from '@/lib/projects';
import { TypeProject } from '@/types/contentfulTypes';
import { getAssetImageData } from '@/utils/contentfulAsset';

type ProjectCardProps = {
  project: TypeProject;
  /** The page's main photo: loads before anything else. */
  priority?: boolean;
  /** Also in view when the page opens. */
  eager?: boolean;
  /** The card stands on the page that lists all projects (see `CollectionCard`). */
  isListing?: boolean;
  size?: CardSize;
  /** Stands in front of the photo, at its lower edge. */
  foot?: ReactNode;
};

const ProjectCard = ({
  project,
  priority = false,
  eager = false,
  isListing = false,
  size,
  foot,
}: ProjectCardProps) => {
  const t = useTranslations('projects');
  const tCategory = useTranslations('categories');
  const locale = useLocale();
  const { coverImage, slug, title, date, category } = project.fields;
  const coverImageData = getAssetImageData(coverImage);
  const meta = [
    category ? localizeCategory(tCategory, category) : t('cardMeta'),
    formatProjectDate(date, 'year', locale),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <CollectionCard
      href={`/projects/${slug}`}
      image={coverImageData ? { src: coverImageData.src, alt: title } : undefined}
      morphName={`project-${slug}`}
      priority={priority}
      eager={eager}
      isListing={isListing}
      size={size}
      foot={foot}
      meta={meta}
      title={title}
    />
  );
};

export default ProjectCard;
