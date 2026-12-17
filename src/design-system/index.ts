/**
 * Brasika design system — import everything visual from here:
 *
 *   import { Text, ButtonLink, Stack, color, space, media } from '@/design-system';
 *
 * See ./README.md for the rules and a component reference.
 */
export { tokens, palette, breakpoints } from './tokens';
export type { Breakpoint, SpaceStep, TextRole } from './tokens';
export {
  vars,
  color,
  space,
  layout,
  radius,
  shadow,
  motion,
  z,
  font,
  fontWeight,
} from './vars';
export { media } from './media';
export { text, focusRing, transition, visuallyHidden } from './mixins';
export { default as GlobalStyles } from './GlobalStyles';

export { Text } from './components/Text';
export type { TextProps, TextTone } from './components/Text';
export { Button, ButtonLink, TextLink, buttonStyles } from './components/Button';
export type { ButtonSize, ButtonVariant } from './components/Button';
export { IconButton, IconGlyph } from './components/IconButton';
export { Page, Container, Stack, Inline, Grid, Split } from './components/Layout';
export type { Gap } from './components/Layout';
export { Surface, MediaFrame, Rule, Divider } from './components/Surface';
export {
  Field,
  FieldLabel,
  FieldInput,
  FieldTextarea,
  FieldMeta,
  FieldError,
  FieldHint,
} from './components/Field';
export { default as Reveal } from './components/Reveal';
export { default as Portal } from './components/Portal';
