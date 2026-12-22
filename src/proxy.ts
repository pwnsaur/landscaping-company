import { NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';

import { routing } from './i18n/routing';

const handleI18n = createMiddleware(routing);

/**
 * Locale routing: `/…` is Latvian, `/en/…` and `/ru/…` are prefixed.
 * The browser language is hidden from detection on purpose: nobody is redirected
 * away from the URL they asked for unless they chose a language with the switcher
 * (the NEXT_LOCALE cookie). Search engines and first-time visitors always get it as linked.
 */
const proxy = (request: NextRequest) => {
  const headers = new Headers(request.headers);
  headers.delete('accept-language');
  return handleI18n(new NextRequest(request, { headers }));
};

export default proxy;

export const config = {
  // Everything except API routes, Next internals and files (anything with a dot).
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
