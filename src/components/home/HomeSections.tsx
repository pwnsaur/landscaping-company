import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import ClosingCta from '@/components/page/ClosingCta';
import ProjectCard from '@/components/ProjectCard';
import TestimonialQuote from '@/components/testimonials/TestimonialQuote';
import {
  color,
  Container,
  Grid,
  Inline,
  layout,
  media,
  Reveal,
  space,
  Stack,
  Text,
  TextLink,
} from '@/design-system';
import { TypeProject } from '@/types/contentfulTypes';

import Process from './Process';
import ServiceIndex, { type ServiceIndexItem } from './ServiceIndex';

export type HomeTestimonial = {
  id: string;
  quote: string;
  author: string;
  context?: string;
  projectHref?: string;
};

type HomeSectionsProps = {
  services?: ServiceIndexItem[];
  featuredProjects: TypeProject[];
  testimonials?: HomeTestimonial[];
};

/** Everything on the home page below the hero. */
const HomeSections = ({ services = [], featuredProjects, testimonials = [] }: HomeSectionsProps) => {
  const t = useTranslations('home');
  const nav = useTranslations('nav');
  const common = useTranslations('common');

  return (
    <>
      <Process />
      <Crest viewBox='0 0 1440 90' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
        <path d='M0 91V52C240 8 520 2 820 30S1280 82 1440 34V91Z' />
      </Crest>

      <Sections gap='section'>
        {services.length > 0 && (
          <Container as='section'>
            <Stack gap={12}>
              <Reveal>
                <Stack gap={4}>
                  <Text variant='eyebrow'>{nav('services')}</Text>
                  <Text variant='title'>{t('servicesTitle')}</Text>
                </Stack>
              </Reveal>
              <ServiceIndex services={services} />
            </Stack>
          </Container>
        )}

        {featuredProjects.length > 0 && (
          <Container as='section'>
            <Stack gap={12}>
              <Reveal>
                <Inline justify='between' align='end' gap={6}>
                  <Stack gap={4}>
                    <Text variant='eyebrow'>{t('projectsEyebrow')}</Text>
                    <Text variant='title'>{t('projectsTitle')}</Text>
                  </Stack>
                  <TextLink href='/projects'>{common('allProjects')}</TextLink>
                </Inline>
              </Reveal>
              <Showcase>
                {featuredProjects.map((project, index) => (
                  <ShowcaseItem key={project.sys.id} $wide={index === 0}>
                    <ProjectCard project={project} priority={false} size={index === 0 ? 'xl' : 'lg'} />
                  </ShowcaseItem>
                ))}
              </Showcase>
            </Stack>
          </Container>
        )}

        {testimonials.length > 0 && (
          <Container as='section'>
            <Stack gap={12}>
              <Reveal>
                <Stack gap={4}>
                  <Text variant='eyebrow'>{t('testimonialsEyebrow')}</Text>
                  <Text variant='title'>{t('testimonialsTitle')}</Text>
                </Stack>
              </Reveal>
              <Grid min='20rem' gap={12}>
                {testimonials.map(({ id, ...testimonial }) => (
                  <Reveal key={id}>
                    <TestimonialQuote {...testimonial} />
                  </Reveal>
                ))}
              </Grid>
            </Stack>
          </Container>
        )}

        <ClosingCta
          title={t('ctaTitle')}
          text={t('ctaText')}
          href='/contacts'
          label={common('contactUs')}
        />
      </Sections>
    </>
  );
};

export default HomeSections;

/** Soft hill line where the dark section gives way to the page. */
const Crest = styled.svg`
  --height: clamp(2.5rem, 6vw, 5.5rem);
  position: relative;
  width: 100%;
  height: var(--height);
  max-width: none;
  margin-top: calc(var(--height) * -1);
  fill: ${color.bg.canvas};
`;

const Sections = styled(Stack)`
  padding: calc(${layout.section} * 0.6) 0 ${layout.pageBottom};
`;

/** One panoramic project with two below it; a plain stack on small screens. */
const Showcase = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${space[14]} ${space[10]};

  ${media.down('md')`
    grid-template-columns: minmax(0, 1fr);
    gap: ${space[12]};
  `}
`;

const ShowcaseItem = styled(Reveal)<{ $wide: boolean }>`
  grid-column: ${({ $wide }) => ($wide ? '1 / -1' : 'auto')};
`;
