import { useLocale } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import {
  CONTACT_FORM_FIELDS,
  getContactFieldError,
  hasContactFormErrors,
  isContactFormFieldName,
  normalizeContactFormFields,
  validateContactFormFields,
} from '@/lib/contactFormValidation';
import { CONTACT_TOPIC_PARAM } from '@/lib/contactTopic';
import type { ContactFormErrors, ContactFormFieldName, ContactFormFields } from '@/types/contactForm';
import useAddressParam, { setAddressParam } from '@/utils/hooks/useAddressParam';
import { loadRecaptcha, recaptchaToken } from '@/utils/recaptcha';
import { submitEmail } from '@/utils/submitEmail';

type Field = HTMLInputElement | HTMLTextAreaElement;
type Problem = 'fixFields' | Exclude<Awaited<ReturnType<typeof submitEmail>>['status'], 'sent'>;

const blankForm: ContactFormFields = {
  name: '',
  email: '',
  phone: '',
  message: '',
};

/**
 * A message someone has begun, kept while they look at other pages or change the language. Only in
 * the memory of this tab: closing or reloading the page forgets it. Never set on the server.
 */
let draft: { fields: ContactFormFields; startedAt: number } | undefined;

export const forgetDraft = () => {
  draft = undefined;
};

/** What stands in the fields on the page itself. */
const writtenAlready = (): Partial<ContactFormFields> => {
  const names = Object.keys(blankForm).filter(isContactFormFieldName);
  const fields = names.map((name) => [name, document.querySelector<HTMLInputElement>(`form #${name}`)?.value] as const);
  return Object.fromEntries(fields.filter(([, value]) => value));
};

/** The words in the fields, and how long they have been in the making. */
const useDraft = () => {
  const [formData, setFormData] = useState<ContactFormFields>(() => draft?.fields ?? blankForm);
  const startedAtRef = useRef(0);

  // On a slow phone somebody may begin to write before React has taken over the page. React knows
  // nothing of those words and would empty the fields again the next time it draws them.
  useLayoutEffect(() => {
    const early = writtenAlready();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the fields themselves know what was written before React came
    if (Object.keys(early).length > 0) setFormData((current) => ({ ...current, ...early }));
  }, []);

  useEffect(() => {
    startedAtRef.current = draft?.startedAt ?? performance.now();
  }, []);

  useEffect(() => {
    const isBlank = Object.values(formData).every((value) => value === '');
    draft = isBlank ? undefined : { fields: formData, startedAt: startedAtRef.current };
  }, [formData]);

  const handleChange = (event: React.ChangeEvent<Field>) => {
    const { id, value } = event.target;
    if (!isContactFormFieldName(id)) return;

    setFormData((current) => ({ ...current, [id]: value }));
  };

  /** Starts a new message, its clock included. */
  const resetForm = () => {
    startedAtRef.current = performance.now();
    setFormData(blankForm);
  };

  /** How long the message has been in the making (a spam signal). */
  const fillTime = () => Math.round(performance.now() - startedAtRef.current);

  return { formData, handleChange, resetForm, fillTime };
};

/** What the message is about, when it begins on the page of a project or a service (`?par=`). */
const useTopic = (topics: Record<string, string>) => {
  const { isHydrating, value: slug } = useAddressParam(CONTACT_TOPIC_PARAM);
  const [forgottenSlug, setForgottenSlug] = useState<string>();
  const topic = slug && slug !== forgottenSlug && Object.hasOwn(topics, slug) ? topics[slug] : undefined;

  const forgetTopic = () => {
    setForgottenSlug(slug ?? undefined);
    setAddressParam(CONTACT_TOPIC_PARAM, null);
  };

  return { isHydrating, topic, forgetTopic };
};

const focusField = (name: ContactFormFieldName | undefined) => {
  if (name) document.getElementById(name)?.focus();
};

type ContactFormOptions = {
  /** Without it Google isn't asked, and every message arrives marked for a second look. */
  recaptchaKey?: string;
  /** Titles of projects and services by slug. */
  topics: Record<string, string>;
};

/**
 * Everything the contact form knows and does: what stands in the fields, what is wrong with it, what it
 * is about and how it is sent. How it looks and what it says is in `ContactForm`, which gives each
 * field its name (`ContactFormFieldName`) as its `id`.
 */
const useContactForm = ({ recaptchaKey, topics }: ContactFormOptions) => {
  const locale = useLocale();
  const { formData, handleChange, resetForm, fillTime } = useDraft();
  /** Until React has taken over the page, nothing here can send. */
  const { isHydrating, topic, forgetTopic } = useTopic(topics);
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** What went wrong with the last attempt. */
  const [problem, setProblem] = useState<Problem>();
  const [errors, setErrors] = useState<ContactFormErrors>({});
  // "Look at the marked fields" leaves with the last mark.
  if (problem === 'fixFields' && !hasContactFormErrors(errors)) setProblem(undefined);
  /** What a naive bot wrote where people see no field. */
  const [trap, setTrap] = useState('');

  const warmUpRecaptcha = () => {
    // Tried again when the message is sent.
    if (recaptchaKey) loadRecaptcha(recaptchaKey).catch(() => {});
  };

  const startAgain = () => {
    resetForm();
    if (topic) forgetTopic();
    setIsSent(false);
  };

  const handleFieldChange = (event: React.ChangeEvent<Field>) => {
    handleChange(event);
    const { id, value } = event.target;
    if (!isContactFormFieldName(id) || !errors[id]) return;

    const nextError = getContactFieldError(id, normalizeContactFormFields({ ...formData, [id]: value }));
    setErrors((current) => ({ ...current, [id]: nextError }));
  };

  const handleFieldBlur = (event: React.FocusEvent<Field>) => {
    const { id } = event.target;
    if (!isContactFormFieldName(id)) return;

    const error = getContactFieldError(id, normalizeContactFormFields(formData));
    // Passing through an empty field is no mistake yet; sending it empty is.
    setErrors((current) => ({ ...current, [id]: error === 'required' ? current[id] : error }));
  };

  /** Return in a field of one line goes on to the next field, as the phone's key says. Only the button sends. */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    const { target } = event;
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !(target instanceof HTMLInputElement)) return;
    event.preventDefault();
    focusField(CONTACT_FORM_FIELDS[CONTACT_FORM_FIELDS.findIndex((field) => field === target.id) + 1]);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const normalized = normalizeContactFormFields(formData);
    const validationErrors = validateContactFormFields(normalized);
    setErrors(validationErrors);

    if (hasContactFormErrors(validationErrors)) {
      setProblem('fixFields');
      focusField(CONTACT_FORM_FIELDS.find((field) => validationErrors[field]));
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
        setErrors({});
        setTrap('');
        setIsSent(true);
        return;
      }

      if (result.errors && hasContactFormErrors(result.errors)) {
        setErrors(result.errors);
        setProblem('fixFields');
        return;
      }

      setProblem(result.status);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentErrors = validateContactFormFields(normalizeContactFormFields(formData));
  /** Filled in well. */
  const isDone = (field: ContactFormFieldName) => !currentErrors[field] && !errors[field];

  return {
    formData,
    errors,
    isDone,
    doneCount: CONTACT_FORM_FIELDS.filter(isDone).length,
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
  };
};

export default useContactForm;
