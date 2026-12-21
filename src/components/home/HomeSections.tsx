import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import ClosingCta from '@/components/page/ClosingCta';
import ProjectCard from '@/components/ProjectCard';
import TestimonialQuote from '@/components/testimonials/TestimonialQuote';
import {
  Container,
  Grid,
  Inline,
  layout,
  Reveal,
  Split,
  Stack,
  Text,
  TextLink,
} from '@/design-system';
import { TypeProject } from '@/types/contentfulTypes';

export type HomeTestimonial = {
  id: string;
  quote: string;
  author: string;
  context?: string;
  projectHref?: string;
};

type HomeSectionsProps = {
  featuredProjects: TypeProject[];
  testimonials?: HomeTestimonial[];
};

/** Everything on the home page below the hero. */
const HomeSections = ({ featuredProjects, testimonials = [] }: HomeSectionsProps) => {
  const t = useTranslations('home');
  const nav = useTranslations('nav');
  const common = useTranslations('common');

  return (
    <Sections gap='section'>
      <Container>
        <Reveal>
          <Split ratio={[1.15, 0.85]} align='end'>
            <Stack gap={4}>
              <Text variant='eyebrow'>{t('approachEyebrow')}</Text>
              <Text variant='title' as='h2'>
                {t('approachTitle')}
              </Text>
            </Stack>
            <Stack gap={6} align='start'>
              <Text tone='muted'>{t('approachText')}</Text>
              <TextLink href='/services'>{nav('services')}</TextLink>
            </Stack>
          </Split>
        </Reveal>
      </Container>

      {featuredProjects.length > 0 && (
        <Container>
          <Stack gap='sectionHead'>
            <Reveal>
              <Inline justify='between' align='end' gap={6}>
                <Stack gap={4}>
                  <Text variant='eyebrow'>{t('projectsEyebrow')}</Text>
                  <Text variant='heading'>{t('projectsTitle')}</Text>
                </Stack>
                <TextLink href='/projects'>{common('allProjects')}</TextLink>
              </Inline>
            </Reveal>
            <Grid>
              {featuredProjects.map((project) => (
                <Reveal key={project.sys.id}>
                  <ProjectCard project={project} priority={false} />
                </Reveal>
              ))}
            </Grid>
          </Stack>
        </Container>
      )}

      {testimonials.length > 0 && (
        <Container>
          <Stack gap='sectionHead'>
            <Reveal>
              <Stack gap={4}>
                <Text variant='eyebrow'>{t('testimonialsEyebrow')}</Text>
                <Text variant='heading' as='h2'>
                  {t('testimonialsTitle')}
                </Text>
              </Stack>
            </Reveal>
            <Grid min='20rem' gap={10}>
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
  );
};

export default HomeSections;

const Sections = styled(Stack)`
  padding: ${layout.section} 0 ${layout.pageBottom};
`;
