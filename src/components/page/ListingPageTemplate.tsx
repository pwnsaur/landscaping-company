import type { ReactNode } from 'react';

import ClosingCta from '@/components/page/ClosingCta';
import PageIntro from '@/components/page/PageIntro';
import { Container, Grid, Page, Reveal, Surface, Text } from '@/design-system';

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

/** Index page: intro, card grid, closing call to action. */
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
    <Page>
      <Container>
        <PageIntro eyebrow={eyebrow} title={title} lead={lead} />
      </Container>

      {items.length > 0 ? (
        <Container>
          <Grid>
            {items.map((item, index) => (
              <Reveal key={index}>{renderItem(item, index)}</Reveal>
            ))}
          </Grid>
        </Container>
      ) : (
        <Container $size='narrow'>
          <Surface>
            <Text align='center'>{emptyStateText}</Text>
          </Surface>
        </Container>
      )}

      <ClosingCta {...cta} />
    </Page>
  );
};

export default ListingPageTemplate;
