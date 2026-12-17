import styled from 'styled-components';

import ProjectCard from '@/components/ProjectCard';
import { TextLink } from '@/components/ui/actions/primitives';
import { CardGrid, ContentContainer } from '@/components/ui/layout/primitives';
import Reveal from '@/components/ui/motion/Reveal';
import ClosingCta from '@/components/ui/page/ClosingCta';
import { Eyebrow, SectionTitle } from '@/components/ui/typography/primitives';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';
import { TypeProject } from '@/types/contentfulTypes';

type HomeSectionsProps = {
  featuredProjects: TypeProject[];
};

const HomeSections = ({ featuredProjects }: HomeSectionsProps) => {
  return (
    <Sections>
      <ContentContainer $size='wide'>
        <Reveal>
          <Intro>
            <IntroLead>
              <Eyebrow>Pieeja</Eyebrow>
              <Statement>
                No pirmās apskates līdz pabeigtam darbam strādā viena komanda.
              </Statement>
            </IntroLead>
            <IntroBody>
              <p>
                Tu redzi skaidru gaitu, termiņu un rezultātu bez liekas
                improvizācijas. Plānojam teritoriju, ierīkojam apstādījumus,
                segumus un mazo arhitektūru, un palīdzam to uzturēt arī pēc
                darbu pabeigšanas.
              </p>
              <TextLink href='/services'>Pakalpojumi</TextLink>
            </IntroBody>
          </Intro>
        </Reveal>
      </ContentContainer>

      {featuredProjects.length > 0 && (
        <ContentContainer $size='wide'>
          <Reveal>
            <SectionHead>
              <div>
                <Eyebrow>Projekti</Eyebrow>
                <SectionTitle>Darbi, kurus vari apskatīt</SectionTitle>
              </div>
              <TextLink href='/projects'>Visi projekti</TextLink>
            </SectionHead>
          </Reveal>
          <CardGrid>
            {featuredProjects.map((project) => (
              <Reveal key={project.sys.id}>
                <ProjectCard project={project} priority={false} />
              </Reveal>
            ))}
          </CardGrid>
        </ContentContainer>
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

const Sections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 7rem;
  padding: 7rem 0 8rem;

  ${media.down('md')`
    gap: 4.5rem;
    padding: 4.5rem 0 5.5rem;
  `}
`;

const Intro = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 4rem;
  align-items: end;

  ${media.down('lg')`
    grid-template-columns: 1fr;
    gap: 1.75rem;
  `}
`;

const IntroLead = styled.div``;

const Statement = styled.h2`
  font-size: clamp(1.9rem, 3.6vw, 3rem);
  line-height: 1.12;
  letter-spacing: -0.015em;
`;

const IntroBody = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.5rem;
  color: ${theme.semantic.text.muted};
  line-height: ${theme.typography.lineHeightRelaxed};
`;

const SectionHead = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  margin-bottom: 2.25rem;

  ${media.down('sm')`
    flex-direction: column;
    align-items: flex-start;
  `}
`;
