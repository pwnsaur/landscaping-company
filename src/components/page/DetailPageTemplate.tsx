import Image from 'next/image';
import type { ReactNode } from 'react';
import styled from 'styled-components';

import FactList, { type Fact } from '@/components/page/FactList';
import PageIntro from '@/components/page/PageIntro';
import {
  color,
  Container,
  MediaFrame,
  media,
  Page,
  Reveal,
  space,
  Split,
  Stack,
  Text,
  text,
  TextLink,
} from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';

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
  /** Eyebrow beside the description when there are no facts, e.g. "Apraksts". */
  bodyLabel: string;
  /** Key facts shown beside the description (category, services). Replace the `bodyLabel` eyebrow. */
  facts?: Fact[];
  sections?: DetailSection[];
};

/** Detail page: back link, intro, full-width cover, rich text, extra sections. */
const DetailPageTemplate = ({
  backHref,
  backLabel,
  title,
  lead,
  meta,
  coverImage,
  body,
  bodyLabel,
  facts = [],
  sections = [],
}: DetailPageTemplateProps) => {
  return (
    <Page>
      <Container>
        <Stack gap={8}>
          <div>
            <TextLink href={backHref} arrow='back'>
              {backLabel}
            </TextLink>
          </div>
          <PageIntro title={title} lead={lead} meta={meta} />
          {coverImage && (
            <Cover ratio='16 / 9'>
              <Image
                src={coverImage.src}
                alt={coverImage.alt}
                fill
                quality={IMAGE_PRESETS.cover.quality}
                preload
                sizes={IMAGE_PRESETS.cover.sizes}
              />
            </Cover>
          )}
        </Stack>
      </Container>

      <Container>
        <Reveal>
          <Split ratio={[1, 2]} gap={12}>
            {facts.length > 0 ? (
              <FactList facts={facts} />
            ) : (
              <Text variant='eyebrow'>{bodyLabel}</Text>
            )}
            <Prose variant='prose' as='article' measure>
              {body}
            </Prose>
          </Split>
        </Reveal>
      </Container>

      {sections.map((section) => (
        <Container key={section.title}>
          <Reveal>
            <Stack as='section' gap='sectionHead'>
              <Text variant='heading'>{section.title}</Text>
              {section.content}
            </Stack>
          </Reveal>
        </Container>
      ))}
    </Page>
  );
};

export default DetailPageTemplate;

const Cover = styled(MediaFrame)`
  max-height: 78svh;

  ${media.down('md')`
    aspect-ratio: 4 / 3;
  `}
`;

/** Styles for rich text coming from Contentful. */
const Prose = styled(Text)`
  > * + * {
    margin-top: ${space[4]};
  }

  h2,
  h3 {
    ${text.subheading}
    margin-top: ${space[8]};
  }

  ul,
  ol {
    padding-left: ${space[5]};
  }

  ul {
    list-style: disc;
  }

  ol {
    list-style: decimal;
  }

  b,
  strong {
    color: ${color.text.strong};
  }

  a {
    color: ${color.text.link};
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;
