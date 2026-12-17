import styled from 'styled-components';

import { ActionLink } from '@/components/ui/actions/primitives';
import { ContentContainer } from '@/components/ui/layout/primitives';
import Reveal from '@/components/ui/motion/Reveal';
import { Rule } from '@/components/ui/typography/primitives';
import { theme } from '@/styles/theme';

type ClosingCtaProps = {
  title: string;
  text: string;
  href: string;
  label: string;
};

const ClosingCta = ({ title, text, href, label }: ClosingCtaProps) => {
  return (
    <ContentContainer $size='narrow'>
      <Reveal>
        <Wrapper>
          <Rule />
          <Title>{title}</Title>
          <Text>{text}</Text>
          <ActionLink href={href} $variant='primary'>
            {label}
          </ActionLink>
        </Wrapper>
      </Reveal>
    </ContentContainer>
  );
};

export default ClosingCta;

const Wrapper = styled.section`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
`;

const Title = styled.h2`
  margin-top: 1.75rem;
  font-size: clamp(1.8rem, 3.4vw, 2.75rem);
  line-height: 1.1;
`;

const Text = styled.p`
  max-width: 40ch;
  margin: 1rem 0 2rem;
  color: ${theme.semantic.text.muted};
  line-height: ${theme.typography.lineHeightRelaxed};
`;
