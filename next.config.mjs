import createNextIntlPlugin from 'next-intl/plugin';

/** Reads src/i18n/request.ts (locale + messages per request). */
const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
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
