'use client';

import styled from 'styled-components';

import { ContentContainer, PageShell } from '@/components/ui/layout/primitives';
import PageIntro from '@/components/ui/page/PageIntro';
import { SoftPanel } from '@/components/ui/surfaces/primitives';
import {
  BodyText,
  Eyebrow,
  SectionTitle as SharedSectionTitle,
} from '@/components/ui/typography/primitives';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';
import ContactForm from '@components/contactForm/ContactForm';

const STEPS = [
  'Saņemam pieprasījumu un iepazīstam situāciju.',
  'Sazināmies ar ieteikto risinājuma virzienu un darbu secību.',
  'Vienojamies par nākamo soli: konsultāciju vai projekta sākumu.',
];

type ContactsPageClientProps = {
  recaptchaKey?: string;
};

const ContactsPageClient = ({ recaptchaKey }: ContactsPageClientProps) => {
  return (
    <PageShell $surface='page'>
      <ContentContainer $size='wide'>
        <PageIntro
          eyebrow='Kontakti'
          title='Pastāsti par teritoriju, un mēs ieteiksim nākamos soļus'
          lead='Aizpildi formu ar situācijas aprakstu. Jo konkrētāks ievads, jo ātrāk varam sagatavot precīzu ieteikumu.'
        />
      </ContentContainer>

      <ContentContainer $size='wide'>
        <ContentGrid>
          <InfoColumn>
            <Eyebrow>Kā notiek sadarbība</Eyebrow>
            <InfoList>
              {STEPS.map((step, index) => (
                <InfoItem key={step}>
                  <ItemStep>{String(index + 1).padStart(2, '0')}</ItemStep>
                  <ItemText>{step}</ItemText>
                </InfoItem>
              ))}
            </InfoList>
          </InfoColumn>

          <FormPanel>
            <FormTitle>Nosūti ziņojumu</FormTitle>
            <FormIntro>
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
            </FormIntro>
            {recaptchaKey ? (
              <ContactForm recaptchaKey={recaptchaKey} />
            ) : (
              <MissingKey>
                Trūkst reCAPTCHA atslēga
                (NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY vai
                GOOGLE_RECAPTCHA_SITE_KEY), tādēļ forma šobrīd nav aktīva.
              </MissingKey>
            )}
          </FormPanel>
        </ContentGrid>
      </ContentContainer>
    </PageShell>
  );
};

export default ContactsPageClient;

const ContentGrid = styled.section`
  margin-top: 4rem;
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  align-items: start;
  gap: 4rem;

  ${media.down('lg')`
    grid-template-columns: 1fr;
    gap: 2.5rem;
    margin-top: 3rem;
  `}
`;

const InfoColumn = styled.div`
  padding-top: 0.5rem;
`;

const InfoList = styled.ol`
  list-style: none;
  display: grid;
  margin-top: 1rem;
`;

const InfoItem = styled.li`
  display: grid;
  grid-template-columns: 3rem 1fr;
  gap: 1rem;
  align-items: baseline;
  padding: 1.4rem 0;
  border-bottom: 1px solid ${theme.semantic.border.subtle};
`;

const ItemStep = styled.span`
  font-family: ${theme.fonts.display};
  font-size: 1.6rem;
  color: ${theme.colors.accent};
`;

const ItemText = styled(BodyText)`
  font-size: 1.05rem;
  line-height: 1.6;
`;

const FormPanel = styled(SoftPanel)`
  display: flex;
  flex-direction: column;
  padding: 2.5rem;

  ${media.down('md')`
    padding: 1.65rem 1.4rem;
  `}
`;

const FormTitle = styled(SharedSectionTitle)``;

const FormIntro = styled(BodyText)`
  margin-top: 0.9rem;
  line-height: 1.6;
  color: ${theme.semantic.text.muted};

  a {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;

const MissingKey = styled.p`
  margin-top: 1.1rem;
  padding: ${theme.spacing.sm} ${theme.spacing.md};
  border: 1px solid ${theme.colors.dangerBorder};
  background: ${theme.colors.dangerSurface};
  color: ${theme.colors.errorText};
  line-height: 1.5;
  font-size: ${theme.fontSizes.normal};
  border-radius: ${theme.radii.md};
  overflow-wrap: anywhere;

  code {
    font-family: monospace;
    background: ${theme.colors.dangerCodeBg};
    padding: 0.06rem ${theme.spacing.xxs};
  }
`;
