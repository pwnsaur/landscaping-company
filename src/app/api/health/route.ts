import { NextResponse } from 'next/server';

import { getContentfulClient } from '@/lib/contentfulClient';
import { mailTransport, resolveMailConfig } from '@/lib/mail';

/**
 * Says whether what visitors depend on still works: signing in to the mailbox, the spam check and
 * Contentful. Nothing is sent. `.github/workflows/watch.yml` asks every day.
 */

const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
/** Anyone may ask, so an answer is given again for a while instead of signing in each time. */
const KEEP_MS = 60_000;

export const runtime = 'nodejs';
export const maxDuration = 30;

const checks = {
  mail: async () => {
    const config = resolveMailConfig();
    if (!config) throw new Error('Mail settings are missing');
    await mailTransport(config).verify();
  },
  /** Google names a wrong secret even when the token is made up. */
  spamCheck: async () => {
    const response = await fetch(RECAPTCHA_VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret: process.env.GOOGLE_RECAPTCHA_SECRET_KEY ?? '', response: 'health' }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    });
    const { 'error-codes': errors = [] } = (await response.json()) as { 'error-codes'?: string[] };
    if (!response.ok || errors.some((code) => code.endsWith('-input-secret'))) {
      throw new Error(`reCAPTCHA answered ${response.status} ${errors.join(', ')}`);
    }
  },
  content: async () => {
    await getContentfulClient().getEntries({ limit: 1, include: 0 });
  },
};

const lookAtAll = async () =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(checks).map(async ([name, check]) => {
        try {
          await check();
          return [name, true] as const;
        } catch (error) {
          console.error(`[health] ${name}`, error);
          return [name, false] as const;
        }
      })
    )
  );

let last: { at: number; result: ReturnType<typeof lookAtAll> } | undefined;

export const GET = async () => {
  if (!last || Date.now() - last.at > KEEP_MS) last = { at: Date.now(), result: lookAtAll() };
  const result = await last.result;
  const isWell = Object.values(result).every(Boolean);

  return NextResponse.json(result, { status: isWell ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
};
