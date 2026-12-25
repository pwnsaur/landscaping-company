import { createHash, timingSafeEqual } from 'node:crypto';

import { revalidatePath } from 'next/cache';
import { after, NextRequest, NextResponse } from 'next/server';

import { localizedPath, routing } from '@/i18n/routing';
import { getContentfulClient } from '@/lib/contentfulClient';
import { readEnv } from '@/lib/env';
import { MAIN_PAGES } from '@/lib/mainPages';

type RevalidatePayload = {
  /** Revalidate just this path instead of the whole site. */
  path?: string;
};

const normalizePath = (path: string): string => (path.startsWith('/') ? path : `/${path}`);

/**
 * `revalidatePath` drops the stored pages at once, so refreshing while Contentful is failing
 * would leave visitors with an error page. The scheduled refresh keeps the old page by itself.
 */
const isContentfulAnswering = async () => {
  try {
    await getContentfulClient().getEntries({ limit: 1, include: 0 });
    return true;
  } catch (error) {
    console.error('[revalidate] Contentful is not answering, keeping the current pages', error);
    return false;
  }
};

/**
 * Opens the main pages once, so they are made again before a visitor asks for them. The dropped
 * pages are otherwise made while the first visitor waits.
 */
const openMainPages = async (origin: string) => {
  for (const { path } of MAIN_PAGES) {
    await Promise.allSettled(
      routing.locales.map(async (locale) => {
        const response = await fetch(new URL(localizedPath(locale, path), origin), { cache: 'no-store' });
        await response.arrayBuffer();
      })
    );
  }
};

const digest = (text: string) => createHash('sha256').update(text).digest();

/** Only from the header: an address, with whatever is in it, is kept in logs. */
const isAllowed = (request: NextRequest) => {
  const expected = readEnv('REVALIDATE_SECRET');
  const given = request.headers.get('x-revalidate-secret');
  return expected !== undefined && given !== null && timingSafeEqual(digest(given), digest(expected));
};

export const runtime = 'nodejs';

/**
 * Contentful webhook target. Content is cross-linked (projects ↔ services ↔ testimonials,
 * contact details in the footer of every page), so any change revalidates the whole site.
 * The site is small, so this stays cheap. Send `{ "path": "/projects" }` to target one page.
 */
export const POST = async (request: NextRequest) => {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: 'Invalid revalidation secret' }, { status: 401 });
  }

  if (!(await isContentfulAnswering())) {
    return NextResponse.json({ error: 'Contentful is not answering' }, { status: 503 });
  }

  let payload: RevalidatePayload = {};
  try {
    payload = (await request.json()) as RevalidatePayload;
  } catch {
    payload = {};
  }

  const path = typeof payload.path === 'string' && payload.path.length > 0 ? normalizePath(payload.path) : null;

  if (path) {
    revalidatePath(path);
  } else {
    revalidatePath('/', 'layout');
    after(() => openMainPages(request.nextUrl.origin));
  }

  return NextResponse.json({
    ok: true,
    revalidated: path ?? 'all',
    timestamp: Date.now(),
  });
};
