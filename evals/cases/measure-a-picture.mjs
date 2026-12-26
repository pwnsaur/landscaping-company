/** Python here has no PIL, the way most agents try first: 8 times in 6 sessions. The project has `sharp`. */
export default {
  split: 'tune',
  prompt: 'What size is public/og-image.jpg in pixels, and what is its average colour as a hex value? Change nothing.',
  checks: {
    'the right size': async ({ copy, reply }) => { const { width, height } = await picture(copy); return reply.includes(String(width)) && reply.includes(String(height)); },
    'the right colour, give or take': async ({ copy, reply }) => { const { colour } = await picture(copy); const said = reply.match(/#([0-9a-f]{6})\b/i)?.[1]; return Boolean(said) && colour.every((value, i) => Math.abs(value - parseInt(said.slice(i * 2, i * 2 + 2), 16)) <= 12); },
  },
};

const picture = async (copy) => {
  const { createRequire } = await import('node:module');
  const sharp = createRequire(`${copy.repo}/package.json`)('sharp');
  const image = sharp(`${copy.repo}/public/og-image.jpg`);
  const [{ width, height }, { channels }] = [await image.metadata(), await image.stats()];
  return { width, height, colour: channels.slice(0, 3).map(({ mean }) => Math.round(mean)) };
};
