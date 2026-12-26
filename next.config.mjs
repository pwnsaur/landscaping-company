import createNextIntlPlugin from 'next-intl/plugin';

import { localeRedirects, localeRewrites, missingFileRewrites, nowhereRewrites } from './src/i18n/localeRules.mjs';

/** Reads src/i18n/request.ts (locale + messages per request). */
const withNextIntl = createNextIntlPlugin({
  experimental: {
    // Messages are parsed during the build, so visitors don't download the parser.
    messages: { path: './src/i18n/messages', locales: 'infer', format: 'json', precompile: true },
  },
});

/** Sent with every response. Vercel adds HSTS on its own. */
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // `npm run latest:prod` serves a copy, so that a new build doesn't pull the files from under it.
  distDir: process.env.SERVED_BUILD ?? '.next',
  poweredByHeader: false,
  headers: async () => [
    { source: '/:path*', headers: SECURITY_HEADERS },
    // A changed font gets a new folder (src/design-system/fonts.ts).
    {
      source: '/fonts/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    },
  ],
  redirects: async () => localeRedirects,
  rewrites: async () => ({
    beforeFiles: localeRewrites,
    afterFiles: missingFileRewrites,
    fallback: nowhereRewrites,
  }),
  env: {
    GOOGLE_RECAPTCHA_SITE_KEY: process.env.GOOGLE_RECAPTCHA_SITE_KEY,
    // Written into the server's code, so that every build has a content store of its own (contentfulData.ts).
    BUILD_STARTED: new Date().toISOString(),
  },
  experimental: {
    scrollRestoration: true,
    // Inline the (small) stylesheet into the HTML to save a render-blocking request.
    inlineCss: true,
    // Pages fetched ahead stay ready for a long read (5 minutes by default).
    staleTimes: { static: 1800 },
    // A new git worktree begins with what another one has already compiled. Does nothing anywhere else.
    turbopackSeedCacheFromWorktree: true,
  },
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [50, 55, 60, 65, 70, 75, 85],
    minimumCacheTTL: 2678400,
    // Few sizes on purpose. The first visitor to need one waits for it to be made (about half a
    // second), so the fewer there are, the sooner every visitor finds them ready.
    deviceSizes: [640, 828, 1080, 1440, 1920],
    imageSizes: [256, 384],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.ctfassets.net',
      },
    ],
  },
  compiler: {
    styledComponents: true,
  },
  turbopack: {
    // On the server as well: the names of styles are made from their text and have to be the same.
    rules: Object.fromEntries(
      ['*.ts', '*.tsx'].map((files) => [
        files,
        { condition: { all: ['production', { not: 'foreign' }] }, loaders: ['./scripts/withoutNotes.mjs'] },
      ])
    ),
  },
};

export default withNextIntl(nextConfig);
