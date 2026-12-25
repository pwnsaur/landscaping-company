type Grecaptcha = {
  ready: (callback: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

/** What the visitor is doing, in Google's words: the server expects the same. */
export const RECAPTCHA_ACTION = 'contact_form_submit';

/** Longer than Google needs, shorter than anyone waits: the rest is fetched while the form is filled in. */
const PATIENCE_MS = 5_000;

let loading: Promise<Grecaptcha> | null = null;

/**
 * Loads the reCAPTCHA v3 script once, on demand. The script is large (~850 KB),
 * so it is only fetched when the visitor starts interacting with the form.
 */
export const loadRecaptcha = (siteKey: string): Promise<Grecaptcha> => {
  loading ??= new Promise<Grecaptcha>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.onload = () => {
      const { grecaptcha } = window;
      if (grecaptcha) grecaptcha.ready(() => resolve(grecaptcha));
      else reject(new Error('reCAPTCHA script loaded without grecaptcha'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('reCAPTCHA script failed to load'));
    };

    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = null;
    throw error;
  });

  return loading;
};

/**
 * What Google gives the visitor to show to our server. Empty when Google is blocked, broken or slow:
 * that is not the visitor's fault, so the message goes without it and the server decides.
 */
export const recaptchaToken = async (siteKey: string): Promise<string> => {
  const asked = loadRecaptcha(siteKey).then((google) => google.execute(siteKey, { action: RECAPTCHA_ACTION }));
  const tooLate = new Promise<string>((resolve) => setTimeout(resolve, PATIENCE_MS, ''));

  return Promise.race([asked, tooLate]).catch(() => '');
};
