import { createNavigation } from 'next-intl/navigation';

import { routing } from './routing';

/**
 * Locale-aware replacements for `next/link` and `next/navigation`. Use these for
 * every internal link and pathname check: they add and strip the `/en`, `/ru` prefix.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
