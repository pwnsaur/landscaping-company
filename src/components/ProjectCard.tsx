import { useLocale, useTranslations } from 'next-intl';

import CollectionCard, { type CollectionCardProps } from '@/components/cards/CollectionCard';
import { localizeCategory } from '@/lib/categories';
import { getAssetImageData } from '@/lib/contentfulAsset';
import { formatProjectDate } from '@/lib/projects';
import { ListedProject } from '@/types/contentfulTypes';

type ProjectCardProps = { project: ListedProject } & Pick<
  CollectionCardProps,
  'priority' | 'eager' | 'isListing' | 'isClear' | 'size'
>;

const ProjectCard = ({ project, ...how }: ProjectCardProps) => {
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
      {...how}
      meta={meta}
      title={title}
    />
  );
};

export default ProjectCard;
