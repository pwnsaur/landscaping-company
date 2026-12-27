import type {
  ContactFormApiResponse,
  ContactFormErrors,
  ContactFormPayload,
  ContactFormStatus,
} from '@/types/contactForm';

type SubmitResult = {
  /** API status, or `timeout` / `failed` when the request itself didn't complete. */
  status: ContactFormStatus | 'timeout' | 'failed';
  errors?: ContactFormErrors;
};

const REQUEST_TIMEOUT_MS = 15_000;

export const submitEmail = async (formData: ContactFormPayload): Promise<SubmitResult> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const req = await fetch('/api/send-mail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
      body: JSON.stringify(formData),
    });
    const body = (await req.json().catch(() => null)) as ContactFormApiResponse | null;

    if (req.ok && body?.success) {
      return { status: 'sent' };
    }

    return {
      status: body?.status ?? 'failed',
      errors: body?.errors,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { status: 'timeout' };
    }

    return { status: 'failed' };
  } finally {
    clearTimeout(timeoutId);
  }
};
