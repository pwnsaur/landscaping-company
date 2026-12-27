'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import styled, { keyframes } from 'styled-components';

import FormSent from '@/components/contactForm/FormSent';
import Input from '@/components/contactForm/Input';
import Plant from '@/components/contactForm/Plant';
import Textarea from '@/components/contactForm/Textarea';
import Topic from '@/components/contactForm/Topic';
import { Button, color, media, space, text, VisuallyHidden } from '@/design-system';
import { CONTACT_FORM_LIMITS } from '@/lib/contactFormValidation';
import type { ContactFormErrorCode, ContactFormFieldName } from '@/types/contactForm';
import useContactForm from '@/utils/hooks/useContactForm';

/** The spam trap's name means nothing to anything that fills in forms for people. */
const TRAP = 'leave-empty';
/** Password managers ask for these instead of `autocomplete`. */
const NOT_FOR_FILLERS = { 'data-1p-ignore': '', 'data-bwignore': '', 'data-lpignore': 'true', 'data-form-type': 'other' };

type ContactFormProps = {
  /** Without it Google isn't asked, and every message arrives marked for a second look. */
  recaptchaKey?: string;
  /** Titles of projects and services by slug, for messages that start on their pages (`?par=`). */
  topics?: Record<string, string>;
  /** Stands above the form and leaves with it once the message is sent. */
  heading?: ReactNode;
};

/** How the form looks and what it says. What it does is in `useContactForm`. */
const ContactForm = ({ recaptchaKey, topics = {}, heading }: ContactFormProps) => {
  const t = useTranslations('form');
  const {
    formData,
    errors,
    isDone,
    doneCount,
    problem,
    topic,
    forgetTopic,
    trap,
    setTrap,
    isHydrating,
    isSubmitting,
    isSent,
    startAgain,
    warmUpRecaptcha,
    handleFieldChange,
    handleFieldBlur,
    handleKeyDown,
    handleSubmit,
  } = useContactForm({ recaptchaKey, topics });

  /** Translated message for a field's error code (`required`, `tooShort`…). */
  const errorMessage = (field: ContactFormFieldName, code?: ContactFormErrorCode) => {
    if (!code) return undefined;
    const min = field === 'name' ? CONTACT_FORM_LIMITS.nameMin : CONTACT_FORM_LIMITS.messageMin;
    return t(`errors.${field}.${code}` as Parameters<typeof t>[0], { min });
  };

  /** What every field has. */
  const field = (name: ContactFormFieldName) => ({
    id: name,
    label: t(name),
    value: formData[name],
    error: errorMessage(name, errors[name]),
    isDone: isDone(name),
    onChange: handleFieldChange,
    onBlur: handleFieldBlur,
    required: true,
  });

  const form = (
    // `post`, so that nothing anyone wrote could ever end up in the address.
    <Form
      method='post'
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      onFocus={warmUpRecaptcha}
      onPointerEnter={warmUpRecaptcha}
      noValidate
    >
      {/* Invisible to people, filled in by naive bots. */}
      <VisuallyHidden as='div' aria-hidden='true'>
        <label htmlFor={TRAP}>{t('trap')}</label>
        <input
          id={TRAP}
          name={TRAP}
          type='text'
          value={trap}
          onChange={(e) => setTrap(e.target.value)}
          autoComplete='off'
          tabIndex={-1}
          {...NOT_FOR_FILLERS}
        />
      </VisuallyHidden>
      {topic && <Topic title={topic} onForget={forgetTopic} />}
      <AllNeeded>{t('allNeeded')}</AllNeeded>
      <Row>
        <Input {...field('name')} type='text' autoComplete='name' maxLength={CONTACT_FORM_LIMITS.nameMax} />
        <Input {...field('email')} type='email' autoComplete='email' inputMode='email' />
      </Row>
      <Input
        {...field('phone')}
        type='tel'
        autoComplete='tel'
        inputMode='tel'
        maxLength={CONTACT_FORM_LIMITS.phoneMax}
      />
      <Textarea {...field('message')} limit={CONTACT_FORM_LIMITS.messageMax} />
      {isHydrating && <NotReady>{t('notReady')}</NotReady>}
      <ProblemLine role='alert'>{problem && t(`status.${problem}`)}</ProblemLine>
      <ActionRow>
        <Button type='submit' disabled={isHydrating || isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? t('sending') : t('submit')}
        </Button>
      </ActionRow>
    </Form>
  );

  return (
    <Bed>
      {!isSent && heading}
      <Growing stage={doneCount} isInBloom={isSent} $isInBloom={isSent} />
      {isSent ? <FormSent onSendAnother={startAgain} /> : form}
    </Bed>
  );
};

export default ContactForm;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${space[3]};
  width: 100%;
`;

/** The form and the plant that grows beside it. On phones the plant waits until it flowers. */
const Bed = styled.div`
  position: relative;

  ${media.up('md')`
    padding-left: ${space[28]};
  `}
`;

const Growing = styled(Plant)<{ $isInBloom: boolean }>`
  ${media.up('md')`
    position: absolute;
    bottom: 0;
    left: calc(-1 * ${space[2]});
    width: 7rem;
    height: min(100%, 30rem);
  `}

  ${({ $isInBloom }) => media.down('md')`
    display: ${$isInBloom ? 'block' : 'none'};
    height: 13rem;
    margin-inline: auto;
  `}
`;

/** Said before writing, so an empty field is no surprise after Send. */
const AllNeeded = styled.p`
  margin-bottom: ${space[3]};
  ${text.small}
  color: ${color.text.muted};
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${space[5]};

  ${media.down('md')`
    grid-template-columns: 1fr;
    gap: ${space[3]};
  `}
`;

const ActionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[6]};
  margin-top: ${space[2]};

  ${media.up('md')`
    padding-bottom: ${space[6]};
  `}

  ${media.down('sm')`
    flex-direction: column;
    align-items: stretch;
  `}
`;

const comeToLight = keyframes`
  to {
    max-height: 12rem;
    margin-top: 0;
    visibility: visible;
  }
`;

/**
 * Only in the server's HTML: React takes it away once the form works. When the scripts never come,
 * it says so after ten seconds, and at once where scripts are turned off. Until then it takes no room.
 */
const NotReady = styled.p`
  max-height: 0;
  margin-top: calc(-1 * ${space[3]});
  overflow: hidden;
  visibility: hidden;
  ${text.label}
  color: ${color.feedback.errorText};
  animation: ${comeToLight} 1ms 10s forwards;

  @media (scripting: none) {
    animation-delay: 0s;
  }
`;

/** Always in the page, so screen readers notice when the text arrives. */
const ProblemLine = styled.p`
  ${text.label}
  color: ${color.feedback.errorText};

  &:empty {
    display: none;
  }
`;
