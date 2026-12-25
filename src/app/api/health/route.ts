import { NextResponse } from 'next/server';

import { getContentfulClient } from '@/lib/contentfulClient';
import { mailTransport, resolveMailConfig } from '@/lib/mail';
import { askGoogle } from '@/lib/robotCheck';

/**
 * Says whether what visitors depend on still works: signing in to the mailbox, the spam check and
 * Contentful. Nothing is sent. `.github/workflows/watch.yml` asks every day.
 */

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
  spamCheck: async () => {
    await askGoogle('health');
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
