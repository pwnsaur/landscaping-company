import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

type RevalidatePayload = {
  /** Revalidate just this path instead of the whole site. */
  path?: string;
};

const normalizePath = (path: string): string => (path.startsWith('/') ? path : `/${path}`);

export const runtime = 'nodejs';

/**
 * Contentful webhook target. Content is cross-linked (projects ↔ services ↔ testimonials,
 * contact details in the footer of every page), so any change revalidates the whole site.
 * The site is small, so this stays cheap. Send `{ "path": "/projects" }` to target one page.
 */
export const POST = async (request: NextRequest) => {
  const secret =
    request.nextUrl.searchParams.get('secret') ||
    request.headers.get('x-revalidate-secret');

  if (!process.env.REVALIDATE_SECRET || secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: 'Invalid revalidation secret' }, { status: 401 });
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
  }

  return NextResponse.json({
    ok: true,
    revalidated: path ?? 'all',
    timestamp: Date.now(),
  });
};
