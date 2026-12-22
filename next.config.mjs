import createNextIntlPlugin from 'next-intl/plugin';

/** Reads src/i18n/request.ts (locale + messages per request). */
const withNextIntl = createNextIntlPlugin();

/** Sent with every response. Vercel adds HSTS on its own. */
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: '/:path*', headers: SECURITY_HEADERS }],
  env: {
    GOOGLE_RECAPTCHA_SITE_KEY: process.env.GOOGLE_RECAPTCHA_SITE_KEY,
  },
  experimental: {
    scrollRestoration: true,
    // Inline the (small) stylesheet into the HTML to save a render-blocking request.
    inlineCss: true,
  },
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [50, 55, 60, 65, 70, 75, 85],
    minimumCacheTTL: 2678400,
    deviceSizes: [640, 750, 828, 960, 1080, 1200, 1536, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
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
};

export default withNextIntl(nextConfig);
