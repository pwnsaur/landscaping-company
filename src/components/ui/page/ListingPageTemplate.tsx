import type { ReactNode } from 'react';
import styled from 'styled-components';

import {
  CardGrid,
  CenteredPanel,
  ContentContainer,
  PageShell,
  SectionStack,
} from '@/components/ui/layout/primitives';
import Reveal from '@/components/ui/motion/Reveal';
import ClosingCta from '@/components/ui/page/ClosingCta';
import PageIntro from '@/components/ui/page/PageIntro';

type CtaConfig = {
  title: string;
  text: string;
  href: string;
  label: string;
};

type ListingPageTemplateProps<T> = {
  eyebrow: string;
  title: string;
  lead: string;
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  emptyStateText: string;
  cta: CtaConfig;
};

const ListingPageTemplate = <T,>({
  eyebrow,
  title,
  lead,
  items,
  renderItem,
  emptyStateText,
  cta,
}: ListingPageTemplateProps<T>) => {
  return (
    <PageShell $surface='page' $variant='listing'>
      <TemplateStack $gap='4.5rem'>
        <ContentContainer $size='wide'>
          <PageIntro eyebrow={eyebrow} title={title} lead={lead} />
        </ContentContainer>

        {items.length > 0 ? (
          <ContentContainer $size='wide'>
            <CardGrid>
              {items.map((item, index) => (
                <Reveal key={index}>{renderItem(item, index)}</Reveal>
              ))}
            </CardGrid>
          </ContentContainer>
        ) : (
          <ContentContainer $size='narrow'>
            <CenteredPanel>{emptyStateText}</CenteredPanel>
          </ContentContainer>
        )}

        <CtaSpacer>
          <ClosingCta {...cta} />
        </CtaSpacer>
      </TemplateStack>
    </PageShell>
  );
};

export default ListingPageTemplate;

const TemplateStack = styled(SectionStack)`
  width: 100%;
`;

const CtaSpacer = styled.div`
  margin-top: 3.5rem;
`;
