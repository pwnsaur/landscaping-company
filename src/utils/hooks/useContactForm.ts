import { useEffect, useRef, useState } from 'react';

import type { ContactFormFields } from '@/types/contactForm';
import { isContactFormFieldName } from '@/utils/contactFormValidation';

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

const useContactForm = () => {
  const [formData, setFormData] = useState<ContactFormFields>(() => draft?.fields ?? blankForm);
  const startedAtRef = useRef(0);

  useEffect(() => {
    startedAtRef.current = draft?.startedAt ?? performance.now();
  }, []);

  useEffect(() => {
    const isBlank = Object.values(formData).every((value) => value === '');
    draft = isBlank ? undefined : { fields: formData, startedAt: startedAtRef.current };
  }, [formData]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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

export default useContactForm;
