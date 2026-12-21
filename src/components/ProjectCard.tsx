import { useLocale, useTranslations } from 'next-intl';

import CollectionCard, { type CardSize } from '@/components/cards/CollectionCard';
import { localizeCategory } from '@/i18n/categories';
import { formatProjectDate } from '@/lib/projects';
import { TypeProject } from '@/types/contentfulTypes';
import { getAssetImageData } from '@/utils/contentfulAsset';

const ProjectCard = ({
  project,
  priority,
  size,
}: {
  project: TypeProject;
  priority: boolean;
  size?: CardSize;
}) => {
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
      priority={priority}
      size={size}
      meta={meta}
      title={title}
      excerpt={excerpt || t('cardFallbackExcerpt')}
    />
  );
};

export default ProjectCard;
