import { useTranslations } from 'next-intl';
import styled, { keyframes } from 'styled-components';

import ContactDetails from '@/components/ContactDetails';
import ContactForm from '@/components/contactForm/ContactForm';
import Horizon from '@/components/landscape/Horizon';
import Arrival from '@/components/page/Arrival';
import Words from '@/components/page/Words';
import {
  color,
  Container,
  hover,
  leaf,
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
  unfoldInView,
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
              <Arrival>
                <Text variant='eyebrow'>{t('eyebrow')}</Text>
              </Arrival>
              <Text variant='headline' measure>
                <Words effect='arrive'>{t('title')}</Words>
              </Text>
              <Arrival turn={3}>
                <Lead variant='lead' measure>
                  {t('lead')}
                </Lead>
              </Arrival>
            </Stack>

            {(phone || email) && (
              <Arrival turn={4}>
                <Stack gap={2} align='start'>
                  {phone && <Direct href={phoneHref(phone)}>{phone}</Direct>}
                  {email && <Direct href={`mailto:${email}`}>{email}</Direct>}
                </Stack>
              </Arrival>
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

const drawAcross = keyframes`
  from { scale: 0 1; }
`;

/** Each step continues the line of the one before, with a leaf where it begins. */
const Step = styled.li`
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: ${space[5]};
  align-items: baseline;

  ${media.up('md')`
    padding-top: ${space[8]};

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: calc(100% + ${space[12]});
      height: 1px;
      background: ${color.border.strong};
      transform-origin: left;
    }

    &:last-of-type::before {
      width: 100%;
    }

    &::after {
      ${leaf}
      ${unfoldInView}
      position: absolute;
      bottom: 100%;
      left: 0;
    }

    @supports (animation-timeline: view()) {
      @media (prefers-reduced-motion: no-preference) {
        &::before {
          animation: ${drawAcross} linear both;
          animation-timeline: view();
          animation-range: entry 100% cover 32%;
        }
      }
    }
  `}
`;

const StepNumber = styled.span`
  ${text.title}
  line-height: 1;
  color: ${color.accent.default};
`;
