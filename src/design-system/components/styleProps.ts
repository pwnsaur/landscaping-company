/**
 * Lets a primitive take plain style props (`gap`, `variant`, `size`) without
 * them reaching the DOM. Wrapping with `styled(Primitive)` keeps the filter.
 *
 *   styled.div.withConfig(styleProps('gap', 'align'))<StackProps>`…`
 */
export const styleProps = (...names: string[]) => {
  const blocked = new Set(names);
  return { shouldForwardProp: (prop: string) => !blocked.has(prop) };
};
