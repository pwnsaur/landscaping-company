import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import ListingPageTemplate from '@/components/page/ListingPageTemplate';
import ServiceCard from '@/components/ServiceCard';
import { getServices } from '@/lib/contentfulData';
import { pageMetadata } from '@/lib/site';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getLocale();
  const t = await getTranslations('services');

  return pageMetadata({
    locale,
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/services',
  });
};

export const revalidate = 900;

const ServicesPage = async () => {
  const locale = await getLocale();
  const [services, t, common] = await Promise.all([
    getServices(locale),
    getTranslations('services'),
    getTranslations('common'),
  ]);

  return (
    <ListingPageTemplate
      eyebrow={t('eyebrow')}
      title={t('title')}
      lead={t('lead')}
      items={services}
      renderItem={(service, index) => (
        <ServiceCard key={service.sys.id} service={service} priority={index === 0} />
      )}
      emptyStateText={t('empty')}
      cta={{
        title: t('ctaTitle'),
        text: t('ctaText'),
        href: '/contacts',
        label: common('contactUs'),
      }}
    />
  );
};

export default ServicesPage;
