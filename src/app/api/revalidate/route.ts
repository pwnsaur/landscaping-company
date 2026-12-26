import { createHash, timingSafeEqual } from 'node:crypto';

import { revalidatePath, revalidateTag } from 'next/cache';
import { after, NextRequest, NextResponse } from 'next/server';

import { localizedPath, routing } from '@/i18n/routing';
import { getContentfulClient } from '@/lib/contentfulClient';
import { CONTENT_TAG } from '@/lib/contentfulData';
import { readEnv } from '@/lib/env';
import { MAIN_PAGES } from '@/lib/mainPages';

type RevalidatePayload = {
  /** Revalidate just this path instead of the whole site. */
  path?: string;
};

const normalizePath = (path: string): string => (path.startsWith('/') ? path : `/${path}`);

/**
 * While Contentful is failing, a page made again would get the old content and count as new, and one
 * dropped by its `path` would leave visitors with an error page.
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
 * Opens the main pages once, so they are made again before a visitor asks for them. Of any other page
 * the first opening still gives the old one, at once, and has the new one made behind it.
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

/** Contentful calls when something is published, but may give the old text for some seconds more. */
const SETTLED_MS = 10_000;

/** What was made from an old answer in the meantime is marked as old as well. */
const markAgain = async () => {
  await new Promise((resolve) => setTimeout(resolve, SETTLED_MS));
  revalidateTag(CONTENT_TAG, 'max');
};

export const runtime = 'nodejs';

/**
 * Contentful webhook target. Content is cross-linked (projects ↔ services ↔ testimonials,
 * contact details in the footer of every page), so any change marks the content and every page as
 * old. Nothing is dropped: a page is made again when it is opened next, and nobody waits. Send `{ "path": "/projects" }` to target one page.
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
    // Next.js keeps a page under where its address leads: Latvian has no language in it, but is made at /lv.
    revalidatePath(`/${routing.defaultLocale}${path}`);
  } else {
    revalidateTag(CONTENT_TAG, 'max');
    after(() => openMainPages(request.nextUrl.origin));
    after(markAgain);
  }

  return NextResponse.json({
    ok: true,
    revalidated: path ?? 'all',
    timestamp: Date.now(),
  });
};
