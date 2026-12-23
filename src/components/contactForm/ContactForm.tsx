'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import styled from 'styled-components';

import Button from '@/components/contactForm/Button';
import FormSent from '@/components/contactForm/FormSent';
import Input from '@/components/contactForm/Input';
import Plant from '@/components/contactForm/Plant';
import Textarea from '@/components/contactForm/Textarea';
import Topic from '@/components/contactForm/Topic';
import { color, media, radius, space, text, visuallyHidden } from '@/design-system';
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
import { executeRecaptcha, loadRecaptcha } from '@/utils/recaptcha';
import { submitEmail } from '@/utils/submitEmail';

const RECAPTCHA_ACTION = 'contact_form_submit';
const FIELD_ORDER: ContactFormFieldName[] = ['name', 'email', 'phone', 'message'];

type ContactFormProps = {
  recaptchaKey: string;
  /** Titles of projects and services by slug, for messages that start on their pages (`?par=`). */
  topics?: Record<string, string>;
  /** Stands above the form and leaves with it once the message is sent. */
  heading?: ReactNode;
};

const ContactForm = ({ recaptchaKey, topics = {}, heading }: ContactFormProps) => {
  const t = useTranslations('form');
  const locale = useLocale();
  const [isSent, setIsSent] = useState(false);
  /** What went wrong with the last attempt, shown above the button. */
  const [problem, setProblem] = useState('');
  const [formErrors, setFormErrors] = useState<ContactFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [website, setWebsite] = useState('');
  const { formData, handleChange, resetForm, fillTime } = useContactForm();
  const { value: topicSlug } = useAddressParam(CONTACT_TOPIC_PARAM);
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
    loadRecaptcha(recaptchaKey).catch(() => {
      // Retried on submit; the submit path reports the failure.
    });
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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    const normalized = normalizeContactFormFields(formData);
    const validationErrors = validateContactFormFields(normalized);

    setFormErrors(validationErrors);

    if (hasContactFormErrors(validationErrors)) {
      setProblem(t('status.fixFields'));
      focusFirstInvalidField(validationErrors);
      return;
    }

    setProblem('');
    setIsSubmitting(true);

    try {
      const recaptchaToken = await executeRecaptcha(
        recaptchaKey,
        RECAPTCHA_ACTION
      ).catch(() => '');

      if (!recaptchaToken) {
        setProblem(t('status.securityCheckFailed'));
        return;
      }

      const result = await submitEmail({
        ...normalized,
        recaptcha: recaptchaToken,
        website,
        fillTimeMs: fillTime(),
        locale,
        topic,
      });

      if (result.status === 'sent') {
        resetForm();
        setFormErrors({});
        setWebsite('');
        setIsSent(true);
        return;
      }

      if (result.errors) {
        setFormErrors((prevState) => ({
          ...prevState,
          ...result.errors,
        }));
      }

      setProblem(t(`status.${result.status}`));
    } catch {
      setProblem(t('status.failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentErrors = validateContactFormFields(normalizeContactFormFields(formData));
  const isDone = (field: ContactFormFieldName) => !currentErrors[field] && !formErrors[field];

  const doneCount = FIELD_ORDER.filter(isDone).length;

  const form = (
    <Form
      onSubmit={handleSubmit}
      onFocus={warmUpRecaptcha}
      onPointerEnter={warmUpRecaptcha}
      noValidate
    >
      <HoneypotField aria-hidden='true'>
        <label htmlFor='website'>{t('honeypot')}</label>
        <input
          id='website'
          name='website'
          type='text'
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          autoComplete='off'
          tabIndex={-1}
        />
      </HoneypotField>
      {topic && <Topic title={topic} onForget={forgetTopic} />}
      <Row>
        <Input
          id='name'
          label={t('name')}
          type='text'
          value={formData.name}
          onChange={handleFieldChange}
          onBlur={handleFieldBlur}
          placeholder={t('namePlaceholder')}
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
          placeholder={t('emailPlaceholder')}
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
        placeholder={t('phonePlaceholder')}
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
        placeholder={t('messagePlaceholder')}
        maxLength={CONTACT_FORM_LIMITS.messageMax}
        error={errorMessage('message', formErrors.message)}
        isDone={isDone('message')}
        required
      />
      <Problem role='alert'>{problem}</Problem>
      <ActionRow>
        <Button type='submit' disabled={isSubmitting} isLoading={isSubmitting}>
          {isSubmitting ? t('sending') : t('submit')}
        </Button>
        <FormHint>{t('consent')}</FormHint>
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

const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${space[5]};

  ${media.down('md')`
    grid-template-columns: 1fr;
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

/** Spam trap: invisible to people, filled in by naive bots. */
const HoneypotField = styled.div`
  ${visuallyHidden}
`;

const FormHint = styled.p`
  ${text.small}
  max-width: 46ch;
  color: ${color.text.muted};
`;

/** Always in the page, so screen readers notice when the text arrives. */
const Problem = styled.p`
  ${text.small}
  padding: ${space[3]} ${space[4]};
  border-radius: ${radius.md};
  background: ${color.feedback.errorSurface};
  color: ${color.feedback.errorText};

  &:empty {
    display: none;
  }
`;
