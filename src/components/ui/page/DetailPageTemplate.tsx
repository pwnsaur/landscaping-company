import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styled from 'styled-components';

import {
  ContentContainer,
  PageShell,
  PlainSection,
  SectionStack,
} from '@/components/ui/layout/primitives';
import Reveal from '@/components/ui/motion/Reveal';
import PageIntro from '@/components/ui/page/PageIntro';
import { MediaFrame } from '@/components/ui/surfaces/primitives';
import {
  Eyebrow,
  SectionTitle as SectionHeading,
} from '@/components/ui/typography/primitives';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';

type CoverImage = {
  src: string;
  alt: string;
};

type DetailSection = {
  title: string;
  content: ReactNode;
};

type DetailPageTemplateProps = {
  backHref: string;
  backLabel: string;
  title: string;
  lead?: string;
  meta?: string;
  coverImage?: CoverImage;
  body: ReactNode;
  bodyLabel?: string;
  sections?: DetailSection[];
};

const DetailPageTemplate = ({
  backHref,
  backLabel,
  title,
  lead,
  meta,
  coverImage,
  body,
  bodyLabel = 'Apraksts',
  sections = [],
}: DetailPageTemplateProps) => {
  return (
    <PageShell $surface='detail' $variant='detail'>
      <TemplateStack $gap={theme.layout.rhythm.section}>
        <ContentContainer $size='wide'>
          <BackLink href={backHref}>{backLabel}</BackLink>
          <PageIntro title={title} lead={lead} meta={meta} />
          {coverImage && (
            <Cover>
              <CoverImageElement
                src={coverImage.src}
                alt={coverImage.alt}
                fill
                quality={IMAGE_PRESETS.cover.quality}
                preload
                sizes={IMAGE_PRESETS.cover.sizes}
              />
            </Cover>
          )}
        </ContentContainer>

        <ContentContainer $size='wide'>
          <Reveal>
            <BodyGrid>
              <Eyebrow>{bodyLabel}</Eyebrow>
              <Description>{body}</Description>
            </BodyGrid>
          </Reveal>
        </ContentContainer>

        {sections.map((section) => (
          <ContentContainer key={section.title} $size='wide'>
            <Reveal>
              <PlainSection>
                <SectionTitle>{section.title}</SectionTitle>
                {section.content}
              </PlainSection>
            </Reveal>
          </ContentContainer>
        ))}
      </TemplateStack>
    </PageShell>
  );
};

export default DetailPageTemplate;

const TemplateStack = styled(SectionStack)`
  width: 100%;
`;

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: 2rem;
  font-size: 0.92rem;
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.semantic.text.muted};
  transition:
    color ${theme.motion.normal} ${theme.motion.easing},
    gap ${theme.motion.normal} ${theme.motion.easing};

  &::before {
    content: '←';
  }

  &:hover {
    gap: 0.7rem;
    color: ${theme.colors.darkGreen};
  }
`;

const Cover = styled(MediaFrame)`
  margin-top: 2.5rem;
  aspect-ratio: 16 / 9;
  max-height: 78svh;
  width: 100%;

  ${media.down('md')`
    aspect-ratio: 4 / 3;
    margin-top: 1.75rem;
  `}
`;

const CoverImageElement = styled(Image)`
  object-fit: cover;
`;

const BodyGrid = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 3rem;

  ${media.down('lg')`
    grid-template-columns: 1fr;
    gap: 1rem;
  `}
`;

const Description = styled.article`
  max-width: 64ch;
  color: ${theme.semantic.text.primary};
  font-size: 1.06rem;
  line-height: ${theme.typography.lineHeightRelaxed};

  > *:first-child {
    margin-top: 0;
  }

  h2,
  h3 {
    margin: 2rem 0 0.75rem;
    font-size: 1.5rem;
    color: ${theme.colors.title};
  }

  p {
    margin: 1rem 0;
  }

  ul,
  ol {
    margin: 1.1rem 0 1.1rem 1.2rem;
  }

  b,
  strong {
    color: ${theme.colors.title};
  }
`;

const SectionTitle = styled(SectionHeading)`
  margin-bottom: 1.75rem;
`;
