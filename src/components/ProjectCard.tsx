import { useLocale, useTranslations } from 'next-intl';

import CollectionCard, { type CardSize } from '@/components/cards/CollectionCard';
import { localizeCategory } from '@/lib/categories';
import { getAssetImageData } from '@/lib/contentfulAsset';
import { formatProjectDate } from '@/lib/projects';
import { ListedProject } from '@/types/contentfulTypes';

type ProjectCardProps = {
  project: ListedProject;
  /** The page's main photo: loads before anything else. */
  priority?: boolean;
  /** Also in view when the page opens. */
  eager?: boolean;
  /** The card stands on the page that lists all projects (see `CollectionCard`). */
  isListing?: boolean;
  /** The card stands on the page of another project, where photos are shown as they are. */
  isClear?: boolean;
  size?: CardSize;
};

const ProjectCard = ({
  project,
  priority = false,
  eager = false,
  isListing = false,
  isClear = false,
  size,
}: ProjectCardProps) => {
  const t = useTranslations('projects');
  const tCategory = useTranslations('categories');
  const locale = useLocale();
  const { coverImage, slug, title, date, category } = project.fields;
  const meta = [
    category ? localizeCategory(tCategory, category) : t('cardMeta'),
    formatProjectDate(date, 'year', locale),
  ]
    .filter(Boolean)
    .join('\u00a0· ');

  return (
    <CollectionCard
      href={`/projects/${slug}`}
      imageSrc={getAssetImageData(coverImage)?.src}
      morphName={`project-${slug}`}
      priority={priority}
      eager={eager}
      isListing={isListing}
      isClear={isClear}
      size={size}
      meta={meta}
      title={title}
    />
  );
};

export default ProjectCard;
