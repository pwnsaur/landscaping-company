export type ContactFormFields = {
  name: string;
  email: string;
  phone: string;
  message: string;
};

export type ContactFormFieldName = keyof ContactFormFields;

/** What is wrong with a field. The form turns it into a message in the visitor's language. */
export type ContactFormErrorCode = 'required' | 'tooShort' | 'tooLong' | 'invalid';

export type ContactFormErrors = Partial<Record<ContactFormFieldName, ContactFormErrorCode>>;

export type ContactFormPayload = ContactFormFields & {
  /** From Google, for the server to check. Empty when Google could not be reached. */
  recaptcha: string;
  /** The hidden field: only a robot writes in it. */
  trap: string;
  /** How long the form was open, measured in the browser (a spam signal). */
  fillTimeMs: number;
  /** Site language the visitor used, so the reply can be in the same language. */
  locale?: string;
  /** The project or service whose page the visitor came from, by its title. */
  topic?: string;
};

/** Outcome of `/api/send-mail`; the form shows a translated message for each. */
export type ContactFormStatus =
  | 'sent'
  | 'invalid_request'
  | 'invalid_fields'
  | 'unavailable';

/** Mail failures, for server logs only (never shown to visitors). */
export type ContactFormMailErrorCode =
  | 'mail_config_missing'
  | 'mail_app_password_required'
  | 'mail_auth_failed'
  | 'mail_transport_unavailable'
  | 'mail_send_failed';

export type ContactFormApiResponse = {
  success: boolean;
  status: ContactFormStatus;
  errors?: ContactFormErrors;
};
