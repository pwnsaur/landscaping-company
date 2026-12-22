import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import ContactDetails from '@/components/ContactDetails';
import ContactForm from '@/components/contactForm/ContactForm';
import Horizon from '@/components/landscape/Horizon';
import {
  color,
  Container,
  hover,
  media,
  Page,
  radius,
  shadow,
  space,
  Split,
  Stack,
  Surface,
  Text,
  text,
  transition,
} from '@/design-system';
import { phoneHref } from '@/lib/siteSettings';

type ContactsContentProps = {
  recaptchaKey?: string;
  phone?: string;
  email?: string;
};

const STEPS = ['step1', 'step2', 'step3'] as const;

/** Contacts: how to reach us on the left, the form on the right, what happens next below. */
const ContactsContent = ({ recaptchaKey, phone, email }: ContactsContentProps) => {
  const t = useTranslations('contacts');

  return (
    <Page>
      <Container>
        <Split ratio={[1.05, 0.95]}>
          <Stack gap={10}>
            <Stack gap={5}>
              <Text variant='eyebrow'>{t('eyebrow')}</Text>
              <Text variant='headline' measure>
                {t('title')}
              </Text>
              <Lead variant='lead' measure>
                {t('lead')}
              </Lead>
            </Stack>

            {(phone || email) && (
              <Stack gap={2} align='start'>
                {phone && <Direct href={phoneHref(phone)}>{phone}</Direct>}
                {email && <Direct href={`mailto:${email}`}>{email}</Direct>}
              </Stack>
            )}

            <Details>
              <ContactDetails fields={['address', 'serviceArea', 'hours', 'social']} />
            </Details>
          </Stack>

          <Panel as='section'>
            <Text variant='heading' as='h2'>
              {t('formTitle')}
            </Text>
            {recaptchaKey ? (
              <ContactForm recaptchaKey={recaptchaKey} />
            ) : (
              <MissingKey>{t('formUnavailable')}</MissingKey>
            )}
            <Notice variant='caption' as='p'>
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
          </Panel>
        </Split>
      </Container>

      <Horizon>
        <Container>
          <Next gap={10}>
            <Text variant='title'>{t('stepsTitle')}</Text>
            <Steps>
              {STEPS.map((step, index) => (
                <Step key={step}>
                  <StepNumber aria-hidden='true'>{index + 1}</StepNumber>
                  <Text variant='prose'>{t(step)}</Text>
                </Step>
              ))}
            </Steps>
          </Next>
        </Container>
      </Horizon>
    </Page>
  );
};

export default ContactsContent;

const Lead = styled(Text)`
  max-width: 44ch;
`;

/** Phone and e-mail, large enough to read out or tap at once. */
const Direct = styled.a`
  ${text.title}
  color: ${color.text.strong};
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-decoration-color: ${color.border.default};
  text-underline-offset: 0.2em;
  ${transition(['color', 'text-decoration-color'])}

  ${hover`
    color: ${color.text.link};
    text-decoration-color: ${color.accent.default};
  `}
`;

const Details = styled.div`
  max-width: 34rem;

  dl {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${space[6]};
  }

  /* A value that wraps must not push its neighbour down. */
  dl > * {
    align-content: start;
  }
`;

const Panel = styled(Surface)`
  border-color: transparent;
  box-shadow: ${shadow.lg};

  ${media.down('sm')`
    padding: ${space[8]} ${space[5]};
  `}
`;

const Notice = styled(Text)`
  margin-top: ${space[6]};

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

/** Side by side, the last step would stand in the sun: this lifts them above it. */
const Next = styled(Stack)`
  ${media.up('md')`
    padding-bottom: ${space[24]};
  `}
`;

const Steps = styled.ol`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${space[12]};

  ${media.down('md')`
    grid-template-columns: minmax(0, 1fr);
    gap: ${space[6]};
  `}
`;

const Step = styled.li`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: ${space[5]};
  align-items: baseline;
`;

const StepNumber = styled.span`
  ${text.title}
  line-height: 1;
  color: ${color.accent.default};
`;
