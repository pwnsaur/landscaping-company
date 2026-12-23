import { useTranslations } from 'next-intl';
import styled, { keyframes } from 'styled-components';

import ContactForm from '@/components/contactForm/ContactForm';
import Horizon from '@/components/landscape/Horizon';
import Arrival from '@/components/page/Arrival';
import Words from '@/components/page/Words';
import {
  color,
  Container,
  drawnLine,
  drawnLineShown,
  hover,
  leaf,
  media,
  Page,
  radius,
  space,
  Split,
  Stack,
  Text,
  text,
  TextLink,
  unfoldInView,
  visuallyHidden,
} from '@/design-system';
import { mapHref, phoneHref } from '@/lib/siteSettings';

type ContactsContentProps = {
  recaptchaKey?: string;
  phone?: string;
  email?: string;
  /** Opening hours, told under the phone number. */
  hours?: string;
  address?: string;
  topics?: Record<string, string>;
};

const STEPS = ['step1', 'step2', 'step3'] as const;

/** Contacts: a few words and how to reach us on the left, the form with its plant on the right, what happens next below. */
const ContactsContent = ({ recaptchaKey, phone, email, hours, address, topics }: ContactsContentProps) => {
  const t = useTranslations('contacts');
  const label = useTranslations('contactDetails');
  const form = useTranslations('form');
  const heading = (
    <Heading variant='heading'>{t('formTitle')}</Heading>
  );

  return (
    <Page>
      <Container>
        <Split ratio={[0.9, 1.1]}>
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

            {(phone || email || address) && (
              <Arrival turn={4}>
                <Stack as='dl' gap={5}>
                  {phone && (
                    <Way>
                      <Hidden>{label('phone')}</Hidden>
                      <dd>
                        <Direct href={phoneHref(phone)}>{phone}</Direct>
                      </dd>
                      {hours && (
                        <Text as='dd' variant='small' tone='muted'>
                          {hours}
                        </Text>
                      )}
                    </Way>
                  )}
                  {email && (
                    <Way>
                      <Hidden>{label('email')}</Hidden>
                      <dd>
                        <Direct href={`mailto:${email}`}>{email}</Direct>
                      </dd>
                    </Way>
                  )}
                  {address && (
                    <Way>
                      <Hidden>{label('address')}</Hidden>
                      <dd>
                        <TextLink href={mapHref(address)} arrow='none' target='_blank' rel='noreferrer'>
                          {address}
                        </TextLink>
                      </dd>
                    </Way>
                  )}
                </Stack>
              </Arrival>
            )}
          </Stack>

          <Letter>
            {recaptchaKey ? (
              <ContactForm recaptchaKey={recaptchaKey} topics={topics} heading={heading} />
            ) : (
              <>
                {heading}
                <MissingKey>{t('formUnavailable')}</MissingKey>
              </>
            )}
            <Notice variant='caption' as='p'>
              {form('consent')}{' '}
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
          </Letter>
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

const Way = styled.div`
  display: grid;
  gap: ${space[1]};
  justify-items: start;
`;

/** A phone number and an address explain themselves; the words are there for screen readers. */
const Hidden = styled.dt`
  ${visuallyHidden}
`;

/** Phone and e-mail, large enough to read out or tap at once. */
const Direct = styled.a`
  ${text.heading}
  display: inline-block;
  color: ${color.text.link};
  ${drawnLine}

  /* Always underlined, faintly; the clay line is drawn over it. */
  box-shadow: 0 1px 0 ${color.border.default};

  ${hover`
    ${drawnLineShown}
  `}
`;

/** Starts below the branch, which hangs over this side of the page. */
const Letter = styled.section`
  ${media.down('lg')`
    padding-top: ${space[6]};
  `}

  ${media.up('lg')`
    padding-top: ${space[16]};
  `}
`;

const Heading = styled(Text)`
  margin-bottom: ${space[8]};
`;

/** Its line is the ground the plant stands on. */
const Notice = styled(Text)`
  padding-top: ${space[4]};
  border-top: 1px solid ${color.border.default};

  ${media.down('md')`
    margin-top: ${space[8]};
  `}

  a {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;

const MissingKey = styled.p`
  margin-bottom: ${space[5]};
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
