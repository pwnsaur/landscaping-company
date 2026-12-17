type Grecaptcha = {
  ready: (callback: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

const SCRIPT_ID = 'google-recaptcha-v3';

let loadPromise: Promise<Grecaptcha> | null = null;

/**
 * Loads the reCAPTCHA v3 script once, on demand. The script is large (~850 KB),
 * so it is only fetched when the visitor starts interacting with the form.
 */
export const loadRecaptcha = (siteKey: string): Promise<Grecaptcha> => {
  if (loadPromise) {
    return loadPromise;
  }

  loadPromise = new Promise<Grecaptcha>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.onload = () => {
      const grecaptcha = window.grecaptcha;

      if (!grecaptcha) {
        reject(new Error('reCAPTCHA script loaded without grecaptcha'));
        return;
      }

      grecaptcha.ready(() => resolve(grecaptcha));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('reCAPTCHA script failed to load'));
    };

    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loadPromise = null;
    throw error;
  });

  return loadPromise;
};

export const executeRecaptcha = async (
  siteKey: string,
  action: string
): Promise<string> => {
  const grecaptcha = await loadRecaptcha(siteKey);
  return grecaptcha.execute(siteKey, { action });
};
