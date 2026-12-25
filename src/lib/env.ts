/**
 * What the server is told from outside: `.env.local` on the Mac, the project's settings on Vercel (README,
 * "Environment variables"). Any of it may be missing, on staging the mail password is on purpose, so
 * whoever reads a value says what happens without it.
 */
type Setting =
  | 'CONTENTFUL_SPACE_ID'
  | 'CONTENTFUL_ACCESS_TOKEN'
  | 'DEEPL_API_KEY'
  | 'EMAIL_SERVICE'
  | 'EMAIL_ADDRESS'
  | 'EMAIL_PASSWORD'
  | 'EMAIL_FROM'
  | 'EMAIL_TO'
  | 'GOOGLE_RECAPTCHA_SECRET_KEY'
  | 'GOOGLE_RECAPTCHA_SITE_KEY'
  | 'NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY'
  | 'NEXT_PUBLIC_SITE_URL'
  | 'REVALIDATE_SECRET'
  | 'VERCEL_PROJECT_PRODUCTION_URL';

/** A value without the blanks that slip in when it is pasted. An empty one counts as missing. */
export const readEnv = (name: Setting): string | undefined => process.env[name]?.trim() || undefined;
