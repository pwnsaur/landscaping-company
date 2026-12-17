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
  return (
    <Sections gap='section'>
      <Container>
        <Reveal>
          <Split ratio={[1.15, 0.85]} align='end'>
            <Stack gap={4}>
              <Text variant='eyebrow'>Pieeja</Text>
              <Text variant='title' as='h2'>
                No pirmās apskates līdz pabeigtam darbam strādā viena komanda.
              </Text>
            </Stack>
            <Stack gap={6} align='start'>
              <Text tone='muted'>
                Tu redzi skaidru gaitu, termiņu un rezultātu bez liekas
                improvizācijas. Plānojam teritoriju, ierīkojam apstādījumus,
                segumus un mazo arhitektūru, un palīdzam to uzturēt arī pēc darbu
                pabeigšanas.
              </Text>
              <TextLink href='/services'>Pakalpojumi</TextLink>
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
                  <Text variant='eyebrow'>Projekti</Text>
                  <Text variant='heading'>Darbi, kurus vari apskatīt</Text>
                </Stack>
                <TextLink href='/projects'>Visi projekti</TextLink>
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
                <Text variant='eyebrow'>Atsauksmes</Text>
                <Text variant='heading' as='h2'>
                  Ko saka klienti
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
        title='Pastāsti par savu teritoriju'
        text='Uzraksti mums, un sakārtosim nākamo soli tavai teritorijai.'
        href='/contacts'
        label='Sazināties'
      />
    </Sections>
  );
};

export default HomeSections;

const Sections = styled(Stack)`
  padding: ${layout.section} 0 ${layout.pageBottom};
`;
