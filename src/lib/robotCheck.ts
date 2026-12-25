import { RECAPTCHA_ACTION } from '@/utils/recaptcha';

import { readEnv } from './env';

type GoogleAnswer = {
  success?: boolean;
  /** From 0 (a robot) to 1 (a person). */
  score?: number;
  action?: string;
  hostname?: string;
  'error-codes'?: string[];
};

export type RobotCheck = {
  /** Google is fairly sure that a person wrote this, on our own page. */
  isPerson: boolean;
  /** The score, when Google gave one. */
  score?: number;
};

const VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
/** Google's own suggestion to begin with. */
const PERSON_FROM = 0.5;
/** The form gives up after 15 s, and the mail has to be sent in that time too. */
const PATIENCE_MS = 5_000;

export const askGoogle = async (token: string): Promise<GoogleAnswer> => {
  const response = await fetch(VERIFY_URL, {
    method: 'POST',
    body: new URLSearchParams({ secret: readEnv('GOOGLE_RECAPTCHA_SECRET_KEY') ?? '', response: token }),
    cache: 'no-store',
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  const answer = (await response.json()) as GoogleAnswer;

  // Google names a wrong or missing secret even when the token is made up.
  const errors = answer['error-codes'] ?? [];
  if (!response.ok || errors.some((code) => code.endsWith('-input-secret'))) {
    throw new Error(`reCAPTCHA answered ${response.status} ${errors.join(', ')}`);
  }
  return answer;
};

/**
 * Whether Google takes the writer for a person. It is a guess: a private window, a VPN or a strict
 * browser is enough for a low score. So a "no" never refuses anyone, it only says that the message
 * needs a second look.
 */
export const checkForRobot = async (token: unknown, host: string | null): Promise<RobotCheck> => {
  if (typeof token !== 'string' || !token) return { isPerson: false };

  try {
    const { success, score, action, hostname } = await askGoogle(token);
    const isOurs = Boolean(success) && action === RECAPTCHA_ACTION && hostname === host?.replace(/:\d+$/, '');
    if (!isOurs) return { isPerson: false };
    return { isPerson: (score ?? 0) >= PERSON_FROM, score };
  } catch (error) {
    console.error('[send-mail] Failed to verify recaptcha', error);
    return { isPerson: false };
  }
};
