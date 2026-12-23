import { useLocale, useTranslations } from 'next-intl';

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
  /** Show the project's summary. Without it the photo and title speak (project mosaics). */
  withExcerpt?: boolean;
};

const ProjectCard = ({
  project,
  priority = false,
  eager = false,
  isListing = false,
  size,
  withExcerpt = false,
}: ProjectCardProps) => {
  const t = useTranslations('projects');
  const tCategory = useTranslations('categories');
  const locale = useLocale();
  const { coverImage, slug, title, excerpt, date, category } = project.fields;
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
      meta={meta}
      title={title}
      excerpt={withExcerpt ? excerpt : undefined}
    />
  );
};

export default ProjectCard;
