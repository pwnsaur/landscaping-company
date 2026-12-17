import type { ReactNode } from 'react';
import styled from 'styled-components';

import { Eyebrow, PageLead, PageTitle } from '@/components/ui/typography/primitives';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';

type PageIntroProps = {
  eyebrow?: ReactNode;
  title: string;
  lead?: string;
  meta?: string;
};

const PageIntro = ({ eyebrow, title, lead, meta }: PageIntroProps) => {
  return (
    <Intro>
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Title>{title}</Title>
      </div>
      {(lead || meta) && (
        <Aside>
          {lead && <Lead>{lead}</Lead>}
          {meta && <Meta>{meta}</Meta>}
        </Aside>
      )}
    </Intro>
  );
};

export default PageIntro;

const Intro = styled.header`
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
  align-items: end;
  gap: 3rem;
  padding-bottom: 2.5rem;
  border-bottom: 1px solid ${theme.semantic.border.subtle};

  ${media.down('lg')`
    grid-template-columns: 1fr;
    gap: 1.25rem;
    padding-bottom: 2rem;
  `}
`;

const Title = styled(PageTitle)`
  margin: 0;
  max-width: 18ch;
`;

const Aside = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const Lead = styled(PageLead)`
  margin: 0;
  max-width: 42ch;
  font-size: ${theme.typography.bodyLarge};
`;

const Meta = styled.p`
  font-size: 0.9rem;
  color: ${theme.semantic.text.subtle};
`;
