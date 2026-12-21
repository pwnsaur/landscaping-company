import type {
  ContactFormApiResponse,
  ContactFormErrors,
  ContactFormPayload,
  ContactFormStatus,
} from '@/types/contactForm';
import sendEmail from '@/utils/sendEmail';

type SubmitResult = {
  isSuccessful: boolean;
  /** API status, or `timeout` / `failed` when the request itself didn't complete. */
  status: ContactFormStatus | 'timeout' | 'failed';
  errors?: ContactFormErrors;
};

const REQUEST_TIMEOUT_MS = 15_000;

export const submitEmail = async (formData: ContactFormPayload): Promise<SubmitResult> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const req = await sendEmail(formData, controller.signal);
    const body = (await req.json().catch(() => null)) as ContactFormApiResponse | null;

    if (req.ok && body?.success) {
      return { isSuccessful: true, status: 'sent' };
    }

    return {
      isSuccessful: false,
      status: body?.status ?? 'failed',
      errors: body?.errors,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { isSuccessful: false, status: 'timeout' };
    }

    return { isSuccessful: false, status: 'failed' };
  } finally {
    clearTimeout(timeoutId);
  }
};
