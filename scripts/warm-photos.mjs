/**
 * Asks the site for every photo in every size it is offered in, so they are all made and waiting
 * in the CDN before a visitor needs one (making one takes about half a second, once a month).
 *
 *   npm run warm                          the live site
 *   npm run warm -- http://localhost:4001 a local production build
 *
 * Run it after a deploy that adds photos or changes their sizes. The CDN keeps photos per region,
 * so run it from the country the visitors are in. Photos that are already there cost nothing.
 */
const [base = 'https://landscaping-company-site.vercel.app'] = process.argv.slice(2);
const AT_ONCE = 6;

const inParallel = async (items, task) => {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      while (queue.length > 0) await task(queue.shift());
    })
  );
};

const text = async (url) => (await fetch(url)).text();

const sitemap = await text(new URL('/sitemap.xml', base));
// The languages show the same photos.
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, url]) => new URL(url).pathname)
  .filter((path) => !/^\/(en|ru)(\/|$)/.test(path));

const photos = new Set();
await inParallel(pages, async (path) => {
  const html = await text(new URL(path, base));
  for (const [match] of html.matchAll(/\/_next\/image\?url=[^\s"',\\]+/g)) {
    photos.add(match.replaceAll('&amp;', '&'));
  }
});

let made = 0;
let failed = 0;
const started = Date.now();
await inParallel(photos, async (path) => {
  const response = await fetch(new URL(path, base), { headers: { accept: 'image/avif,image/webp,*/*' } });
  await response.arrayBuffer();
  if (!response.ok) failed += 1;
  else if (/miss/i.test(response.headers.get('x-vercel-cache') ?? response.headers.get('x-nextjs-cache') ?? '')) made += 1;
});

console.log(
  `${pages.length} pages, ${photos.size} photo files: ${made} made now, ${photos.size - made - failed} were ready` +
    `${failed ? `, ${failed} failed` : ''} (${Math.round((Date.now() - started) / 1000)} s)`
);
if (failed) process.exitCode = 1;
