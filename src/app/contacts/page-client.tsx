'use client';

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

const STEPS = [
  'Saņemam pieprasījumu un iepazīstam situāciju.',
  'Sazināmies ar ieteikto risinājuma virzienu un darbu secību.',
  'Vienojamies par nākamo soli: konsultāciju vai projekta sākumu.',
];

const ContactsPageClient = ({ recaptchaKey }: ContactsPageClientProps) => {
  return (
    <Page>
      <Container>
        <Stack gap='sectionHead'>
          <PageIntro
            eyebrow='Kontakti'
            title='Pastāsti par teritoriju, un mēs ieteiksim nākamos soļus'
            lead='Aizpildi formu ar situācijas aprakstu. Jo konkrētāks ievads, jo ātrāk varam sagatavot precīzu ieteikumu.'
          />

          <Split ratio={[0.8, 1.2]}>
            <Stack gap={10}>
              <Stack gap={4}>
                <Text variant='eyebrow'>Kā notiek sadarbība</Text>
                <ol>
                  {STEPS.map((step, index) => (
                    <Step key={step}>
                      <StepNumber aria-hidden='true'>
                        {String(index + 1).padStart(2, '0')}
                      </StepNumber>
                      <Text variant='prose'>{step}</Text>
                    </Step>
                  ))}
                </ol>
              </Stack>
              <ContactDetails />
            </Stack>

            <Surface as='section'>
              <Stack gap={3}>
                <Text variant='heading' as='h2'>
                  Nosūti ziņojumu
                </Text>
                <Notice variant='small'>
                  Atbildam iespējami ātri darba laikā. Forma izmanto reCAPTCHA
                  aizsardzību pret spamu, uz kuru attiecas Google{' '}
                  <a href='https://policies.google.com/privacy' target='_blank' rel='noreferrer'>
                    privātuma politika
                  </a>{' '}
                  un{' '}
                  <a href='https://policies.google.com/terms' target='_blank' rel='noreferrer'>
                    lietošanas noteikumi
                  </a>
                  .
                </Notice>
              </Stack>
              {recaptchaKey ? (
                <ContactForm recaptchaKey={recaptchaKey} />
              ) : (
                <MissingKey>
                  Trūkst reCAPTCHA atslēga (NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY vai
                  GOOGLE_RECAPTCHA_SITE_KEY), tādēļ forma šobrīd nav aktīva.
                </MissingKey>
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
