'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import styled, { keyframes } from 'styled-components';

import Button from '@/components/contactForm/Button';
import FormSent from '@/components/contactForm/FormSent';
import Input from '@/components/contactForm/Input';
import Plant from '@/components/contactForm/Plant';
import Textarea from '@/components/contactForm/Textarea';
import Topic from '@/components/contactForm/Topic';
import { color, media, space, text, visuallyHidden } from '@/design-system';
import { CONTACT_TOPIC_PARAM } from '@/lib/contactTopic';
import type {
  ContactFormErrorCode,
  ContactFormErrors,
  ContactFormFieldName,
} from '@/types/contactForm';
import {
  CONTACT_FORM_LIMITS,
  getContactFieldError,
  hasContactFormErrors,
  isContactFormFieldName,
  normalizeContactFormFields,
  validateContactFormFields,
} from '@/utils/contactFormValidation';
import useAddressParam, { setAddressParam } from '@/utils/hooks/useAddressParam';
import useContactForm from '@/utils/hooks/useContactForm';
import { loadRecaptcha, recaptchaToken } from '@/utils/recaptcha';
import { submitEmail } from '@/utils/submitEmail';

const FIELD_ORDER: ContactFormFieldName[] = ['name', 'email', 'phone', 'message'];
/** The spam trap's name means nothing to anything that fills in forms for people. */
const TRAP = 'leave-empty';
/** Password managers ask for these instead of `autocomplete`. */
const NOT_FOR_FILLERS = { 'data-1p-ignore': '', 'data-bwignore': '', 'data-lpignore': 'true', 'data-form-type': 'other' };

type Problem = 'fixFields' | Exclude<Awaited<ReturnType<typeof submitEmail>>['status'], 'sent'>;

type ContactFormProps = {
  /** Without it Google isn't asked, and every message arrives marked for a second look. */
  recaptchaKey?: string;
  /** Titles of projects and services by slug, for messages that start on their pages (`?par=`). */
  topics?: Record<string, string>;
  /** Stands above the form and leaves with it once the message is sent. */
  heading?: ReactNode;
};

const ContactForm = ({ recaptchaKey, topics = {}, heading }: ContactFormProps) => {
  const t = useTranslations('form');
  const locale = useLocale();
  const [isSent, setIsSent] = useState(false);
  /** What went wrong with the last attempt, told above the button. */
  const [problem, setProblem] = useState<Problem>();
  const [formErrors, setFormErrors] = useState<ContactFormErrors>({});
  // "Look at the marked fields" leaves with the last mark.
  if (problem === 'fixFields' && !hasContactFormErrors(formErrors)) setProblem(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [trap, setTrap] = useState('');
  const { formData, handleChange, resetForm, fillTime } = useContactForm();
  /** Until React has taken over the page, nothing here can send. */
  const { isHydrating, value: topicSlug } = useAddressParam(CONTACT_TOPIC_PARAM);
  const [forgottenSlug, setForgottenSlug] = useState<string>();
  const topic =
    topicSlug && topicSlug !== forgottenSlug && Object.hasOwn(topics, topicSlug) ? topics[topicSlug] : undefined;
  const forgetTopic = () => {
    setForgottenSlug(topicSlug ?? undefined);
    setAddressParam(CONTACT_TOPIC_PARAM, null);
  };

  /** Translated message for a field's error code (`required`, `tooShort`…). */
  const errorMessage = (field: ContactFormFieldName, code?: ContactFormErrorCode) => {
    if (!code) return undefined;
    const min = field === 'name' ? CONTACT_FORM_LIMITS.nameMin : CONTACT_FORM_LIMITS.messageMin;
    return t(`errors.${field}.${code}` as Parameters<typeof t>[0], { min });
  };

  const warmUpRecaptcha = () => {
    // Tried again when the message is sent.
    if (recaptchaKey) loadRecaptcha(recaptchaKey).catch(() => {});
  };

  const startAgain = () => {
    resetForm();
    if (topic) forgetTopic();
    setIsSent(false);
  };

  const focusFirstInvalidField = (errors: ContactFormErrors) => {
    for (const field of FIELD_ORDER) {
      if (!errors[field]) {
        continue;
      }

      document.getElementById(field)?.focus();
      break;
    }
  };

  const handleFieldChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    handleChange(e);
    const { id, value } = e.target;

    if (!isContactFormFieldName(id) || !formErrors[id]) {
      return;
    }

    const nextValues = normalizeContactFormFields({
      ...formData,
      [id]: value,
    });
    const nextError = getContactFieldError(id, nextValues);

    setFormErrors((prevState) => ({
      ...prevState,
      [id]: nextError,
    }));
  };

  const handleFieldBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { id } = e.target;

    if (!isContactFormFieldName(id)) {
      return;
    }

    const error = getContactFieldError(id, normalizeContactFormFields(formData));

    // Passing through an empty field is no mistake yet; sending it empty is.
    setFormErrors((prevState) => ({
      ...prevState,
      [id]: error === 'required' ? prevState[id] : error,
    }));
  };

  /** Return in a field of one line goes on to the next field, as the phone's key says. Only the button sends. */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    const next = FIELD_ORDER[FIELD_ORDER.findIndex((field) => field === (e.target as HTMLInputElement).id) + 1];
    if (next) document.getElementById(next)?.focus();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    const normalized = normalizeContactFormFields(formData);
    const validationErrors = validateContactFormFields(normalized);

    setFormErrors(validationErrors);

    if (hasContactFormErrors(validationErrors)) {
      setProblem('fixFields');
      focusFirstInvalidField(validationErrors);
      return;
    }

    setProblem(undefined);
    setIsSubmitting(true);

    try {
      const result = await submitEmail({
        ...normalized,
        recaptcha: recaptchaKey ? await recaptchaToken(recaptchaKey) : '',
        trap,
        fillTimeMs: fillTime(),
        locale,
        topic,
      });

      if (result.status === 'sent') {
        resetForm();
        setFormErrors({});
        setTrap('');
        setIsSent(true);
        return;
      }

      if (result.errors && hasContactFormErrors(result.errors)) {
        setFormErrors(result.errors);
        setProblem('fixFields');
        return;
      }

      setProblem(result.status);
    } catch {
      setProblem('failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentErrors = validateContactFormFields(normalizeContactFormFields(formData));
  const isDone = (field: ContactFormFieldName) => !currentErrors[field] && !formErrors[field];

  const doneCount = FIELD_ORDER.filter(isDone).length;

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
      <Trap aria-hidden='true'>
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
      </Trap>
      {topic && <Topic title={topic} onForget={forgetTopic} />}
      <AllNeeded>{t('allNeeded')}</AllNeeded>
      <Row>
        <Input
          id='name'
          label={t('name')}
          type='text'
          value={formData.name}
          onChange={handleFieldChange}
          onBlur={handleFieldBlur}
          autoComplete='name'
          maxLength={CONTACT_FORM_LIMITS.nameMax}
          error={errorMessage('name', formErrors.name)}
          isDone={isDone('name')}
          required
        />
        <Input
          id='email'
          label={t('email')}
          type='email'
          onChange={handleFieldChange}
          onBlur={handleFieldBlur}
          value={formData.email}
          autoComplete='email'
          inputMode='email'
          error={errorMessage('email', formErrors.email)}
          isDone={isDone('email')}
          required
        />
      </Row>
      <Input
        id='phone'
        label={t('phone')}
        type='tel'
        onChange={handleFieldChange}
        onBlur={handleFieldBlur}
        value={formData.phone}
        autoComplete='tel'
        inputMode='tel'
        maxLength={CONTACT_FORM_LIMITS.phoneMax}
        error={errorMessage('phone', formErrors.phone)}
        isDone={isDone('phone')}
        required
      />
      <Textarea
        id='message'
        label={t('message')}
        onChange={handleFieldChange}
        onBlur={handleFieldBlur}
        value={formData.message}
        limit={CONTACT_FORM_LIMITS.messageMax}
        error={errorMessage('message', formErrors.message)}
        isDone={isDone('message')}
        required
      />
      {isHydrating && <NotReady>{t('notReady')}</NotReady>}
      <ProblemLine role='alert'>{problem && t(`status.${problem}`)}</ProblemLine>
      <ActionRow>
        <Button type='submit' disabled={isHydrating || isSubmitting} isLoading={isSubmitting}>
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

/** Invisible to people, filled in by naive bots. */
const Trap = styled.div`
  ${visuallyHidden}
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
