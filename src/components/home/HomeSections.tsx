import { useTranslations } from 'next-intl';
import styled, { css } from 'styled-components';

import Daybreak from '@/components/landscape/Daybreak';
import ClosingCta from '@/components/page/ClosingCta';
import ProjectCard from '@/components/ProjectCard';
import {
  Container,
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
import ServicePath, { type ServicePathItem } from './ServicePath';
import Voices, { type Voice } from './Voices';

type HomeSectionsProps = {
  services?: ServicePathItem[];
  featuredProjects: TypeProject[];
  testimonials?: Voice[];
};

/** Everything on the home page below the hero. */
const HomeSections = ({ services = [], featuredProjects, testimonials = [] }: HomeSectionsProps) => {
  const t = useTranslations('home');
  const nav = useTranslations('nav');
  const common = useTranslations('common');

  return (
    <>
      <Process />
      <Daybreak />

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
              <ServicePath services={services} />
            </Stack>
          </Container>
        )}

        {featuredProjects.length > 0 && (
          <Container as='section'>
            <Stack gap={12}>
              <Reveal>
                <Stack gap={4}>
                  <Text variant='eyebrow'>{t('projectsEyebrow')}</Text>
                  <Text variant='title'>{t('projectsTitle')}</Text>
                </Stack>
              </Reveal>
              <Walk>
                {featuredProjects.map((project, index) => (
                  <Stop key={project.sys.id} $stop={index}>
                    <ProjectCard project={project} size={index === 0 ? 'xl' : 'lg'} />
                  </Stop>
                ))}
              </Walk>
              <Onward>
                <TextLink href='/projects'>{common('allProjects')}</TextLink>
              </Onward>
            </Stack>
          </Container>
        )}

        {testimonials.length > 0 && <Voices voices={testimonials} />}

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

const Sections = styled(Stack)`
  padding: 0 0 ${layout.pageBottom};
`;

/** Three places to stop at, each with room around it: one wide view, then one on either side of the way. */
const Walk = styled.div`
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  row-gap: ${space[20]};

  ${media.down('md')`
    row-gap: ${space[14]};
  `}
`;

const STOPS = [
  { wide: '1 / -1', phone: '1 / -1', ratio: '1', lower: false },
  { wide: '6 / -1', phone: '3 / -1', ratio: '4 / 5', lower: false },
  { wide: '1 / 5', phone: '1 / -3', ratio: '1', lower: true },
] as const;

const Stop = styled(Reveal)<{ $stop: number }>`
  ${({ $stop }) => {
    const { wide, phone, ratio, lower } = STOPS[$stop % STOPS.length]!;
    return css`
      grid-column: ${wide};
      ${lower && 'grid-row: 2; align-self: end;'}

      ${media.down('md')`
        --mosaic-ratio: ${ratio};
        grid-column: ${phone};
        grid-row: auto;
      `}
    `;
  }}
`;

const Onward = styled(Reveal)`
  display: flex;
  justify-content: center;
`;
