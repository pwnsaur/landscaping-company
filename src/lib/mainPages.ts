/**
 * The pages in the menu, in its order. `path` is without the language, `name` is its text under `nav`
 * in the messages, `priority` is for search engines (`app/sitemap.ts`).
 */
export const MAIN_PAGES = [
  { path: '/', name: 'home', priority: 1 },
  { path: '/services', name: 'services', priority: 0.9 },
  { path: '/projects', name: 'projects', priority: 0.9 },
  { path: '/about', name: 'about', priority: 0.6 },
  { path: '/contacts', name: 'contacts', priority: 0.8 },
] as const;
