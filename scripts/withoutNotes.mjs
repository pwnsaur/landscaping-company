/**
 * Leaves out comments that stand on lines of their own, when the site is built for visitors
 * (`turbopack.rules` in `next.config.mjs`). In code the build does that anyway, but not in styles:
 * those are text to it, and every visitor would download our notes, 1.7 KB on a project's page.
 * The option of styled-components for this (`minify`) has no effect with Turbopack.
 */
const NOTE = /^[ \t]*\/\*(?:(?!\*\/)[^])*\*\/[ \t]*\n/gm;

const withoutNotes = (source) => source.replace(NOTE, '');

export default withoutNotes;
