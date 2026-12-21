'use client';

import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import ContactDetails from '@/components/ContactDetails';
import PageIntro from '@/components/page/PageIntro';
import {
  color,
  Container,
  Page,
  radius,
  space,
  Split,
  Stack,
  Surface,
  Text,
  text,
} from '@/design-system';
import ContactForm from '@components/contactForm/ContactForm';

type ContactsPageClientProps = {
  recaptchaKey?: string;
};

const STEPS = ['step1', 'step2', 'step3'] as const;

const ContactsPageClient = ({ recaptchaKey }: ContactsPageClientProps) => {
  const t = useTranslations('contacts');

  return (
    <Page>
      <Container>
        <Stack gap='sectionHead'>
          <PageIntro
            eyebrow={t('eyebrow')}
            title={t('title')}
            lead={t('lead')}
          />

          <Split ratio={[0.8, 1.2]}>
            <Stack gap={10}>
              <Stack gap={4}>
                <Text variant='eyebrow'>{t('stepsTitle')}</Text>
                <ol>
                  {STEPS.map((step, index) => (
                    <Step key={step}>
                      <StepNumber aria-hidden='true'>
                        {String(index + 1).padStart(2, '0')}
                      </StepNumber>
                      <Text variant='prose'>{t(step)}</Text>
                    </Step>
                  ))}
                </ol>
              </Stack>
              <ContactDetails />
            </Stack>

            <Surface as='section'>
              <Stack gap={3}>
                <Text variant='heading' as='h2'>
                  {t('formTitle')}
                </Text>
                <Notice variant='small'>
                  {t.rich('notice', {
                    privacy: (chunks) => (
                      <a href='https://policies.google.com/privacy' target='_blank' rel='noreferrer'>
                        {chunks}
                      </a>
                    ),
                    terms: (chunks) => (
                      <a href='https://policies.google.com/terms' target='_blank' rel='noreferrer'>
                        {chunks}
                      </a>
                    ),
                  })}
                </Notice>
              </Stack>
              {recaptchaKey ? (
                <ContactForm recaptchaKey={recaptchaKey} />
              ) : (
                <MissingKey>{t('formUnavailable')}</MissingKey>
              )}
            </Surface>
          </Split>
        </Stack>
      </Container>
    </Page>
  );
};

export default ContactsPageClient;

const Step = styled.li`
  display: grid;
  grid-template-columns: ${space[12]} 1fr;
  gap: ${space[4]};
  align-items: baseline;
  padding: ${space[6]} 0;
  border-bottom: 1px solid ${color.border.subtle};
`;

const StepNumber = styled.span`
  ${text.heading}
  line-height: 1;
  color: ${color.accent.default};
  font-variant-numeric: tabular-nums;
`;

const Notice = styled(Text)`
  a {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;

const MissingKey = styled.p`
  margin-top: ${space[5]};
  padding: ${space[3]} ${space[4]};
  border: 1px solid ${color.feedback.errorBorder};
  border-radius: ${radius.md};
  background: ${color.feedback.errorSurface};
  color: ${color.feedback.errorText};
  overflow-wrap: anywhere;
`;
