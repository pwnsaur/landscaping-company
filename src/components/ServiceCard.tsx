import { useTranslations } from 'next-intl';

import CollectionCard from '@/components/cards/CollectionCard';
import { TypeService } from '@/types/contentfulTypes';
import { getAssetImageData } from '@/utils/contentfulAsset';

const ServiceCard = ({
  service,
  priority,
}: {
  service: TypeService;
  priority: boolean;
}) => {
  const t = useTranslations('services');
  const common = useTranslations('common');
  const { coverImage, slug, title, excerpt } = service.fields;
  const coverImageData = getAssetImageData(coverImage);

  return (
    <CollectionCard
      href={`/services/${slug}`}
      image={coverImageData ? { src: coverImageData.src, alt: title } : undefined}
      priority={priority}
      meta={t('cardMeta')}
      title={title}
      excerpt={excerpt || t('cardFallbackExcerpt')}
      actionLabel={common('learnMore')}
    />
  );
};

export default ServiceCard;
