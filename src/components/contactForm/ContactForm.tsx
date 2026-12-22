'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import { color, media, space, text, visuallyHidden } from '@/design-system';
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
import { executeRecaptcha, loadRecaptcha } from '@/utils/recaptcha';
import { submitEmail } from '@/utils/submitEmail';
import Button from '@components/contactForm/Button';
import Input from '@components/contactForm/Input';
import SubmitModal from '@components/contactForm/SubmitModal';
import Textarea from '@components/contactForm/Textarea';
import useContactForm from '@utils/hooks/useContactForm';

const RECAPTCHA_ACTION = 'contact_form_submit';
const FIELD_ORDER: ContactFormFieldName[] = ['name', 'email', 'phone', 'message'];

type ContactFormProps = {
  recaptchaKey: string;
};

const ContactForm = ({ recaptchaKey }: ContactFormProps) => {
  const t = useTranslations('form');
  const locale = useLocale();
  const [submitResult, setSubmitResult] = useState({
    isModalOpen: false,
    message: '',
    isError: false,
  });
  const [formErrors, setFormErrors] = useState<ContactFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [website, setWebsite] = useState('');
  const openedAtRef = useRef(0);

  useEffect(() => {
    openedAtRef.current = performance.now();
  }, []);

  const { formData, handleChange, resetForm } = useContactForm();

  /** Translated message for a field's error code (`required`, `tooShort`…). */
  const errorMessage = (field: ContactFormFieldName, code?: ContactFormErrorCode) => {
    if (!code) return undefined;
    const min = field === 'name' ? CONTACT_FORM_LIMITS.nameMin : CONTACT_FORM_LIMITS.messageMin;
    return t(`errors.${field}.${code}` as Parameters<typeof t>[0], { min });
  };

  const closeModal = () => {
    setSubmitResult((prev) => ({ ...prev, isModalOpen: false }));
  };

  const warmUpRecaptcha = () => {
    loadRecaptcha(recaptchaKey).catch(() => {
      // Retried on submit; the submit path reports the failure.
    });
  };

  const openModal = (message: string, isError: boolean) => {
    setSubmitResult({ isModalOpen: true, message, isError });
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

    const normalized = normalizeContactFormFields(formData);

    setFormErrors((prevState) => ({
      ...prevState,
      [id]: getContactFieldError(id, normalized),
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
      setSubmitResult({
        isModalOpen: false,
        message: t('status.fixFields'),
        isError: true,
      });
      focusFirstInvalidField(validationErrors);
      return;
    }

    setSubmitResult({ isModalOpen: false, message: '', isError: false });
    setIsSubmitting(true);

    try {
      const recaptchaToken = await executeRecaptcha(
        recaptchaKey,
        RECAPTCHA_ACTION
      ).catch(() => '');

      if (!recaptchaToken) {
        openModal(t('status.securityCheckFailed'), true);
        return;
      }

      const result = await submitEmail({
        ...normalized,
        recaptcha: recaptchaToken,
        website,
        fillTimeMs: Math.round(performance.now() - openedAtRef.current),
        locale,
      });

      if (result.errors) {
        setFormErrors((prevState) => ({
          ...prevState,
          ...result.errors,
        }));
      }

      openModal(t(`status.${result.status}`), !result.isSuccessful);

      if (result.isSuccessful) {
        openedAtRef.current = performance.now();
        resetForm();
        setFormErrors({});
        setWebsite('');
      }
    } catch {
      openModal(t('status.failed'), true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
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
          required
        />
        <ActionRow>
          <Button type='submit' disabled={isSubmitting} isLoading={isSubmitting}>
            {isSubmitting ? t('sending') : t('submit')}
          </Button>
          <FormHint>{t('consent')}</FormHint>
        </ActionRow>
        <FormStatus
          role={submitResult.isError ? 'alert' : 'status'}
          $isError={submitResult.isError}
        >
          {submitResult.message}
        </FormStatus>
      </Form>
      <SubmitModal
        isOpen={submitResult.isModalOpen}
        message={submitResult.message}
        isError={submitResult.isError}
        onClose={closeModal}
      />
    </>
  );
};

export default ContactForm;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${space[5]};
  width: 100%;
  margin-top: ${space[8]};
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

const FormStatus = styled.p<{ $isError: boolean }>`
  ${text.caption}
  min-height: 1.25rem;
  color: ${({ $isError }) => ($isError ? color.feedback.errorText : color.text.muted)};
`;
