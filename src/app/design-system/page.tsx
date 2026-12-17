import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import styled from 'styled-components';

import {
  Button,
  ButtonLink,
  color,
  Container,
  Divider,
  Field,
  FieldError,
  FieldHint,
  FieldInput,
  FieldLabel,
  FieldMeta,
  FieldTextarea,
  Grid,
  IconButton,
  IconGlyph,
  Inline,
  MediaFrame,
  Page,
  radius,
  Rule,
  shadow,
  space,
  Split,
  Stack,
  Surface,
  Text,
  TextLink,
  tokens,
  vars,
} from '@/design-system';
import type { TextRole } from '@/design-system';

/**
 * Living reference for the design system: every token and component, rendered.
 * Dev only (404 in production). Use it to check visual changes in one screenshot:
 * http://localhost:4000/design-system
 */

export const metadata: Metadata = {
  title: 'Dizaina sistēma',
  robots: { index: false, follow: false },
};

type Tree = { readonly [key: string]: string | Tree };

const flatten = (tree: Tree, refs: Tree, path: string[] = []): { name: string; value: string; ref: string }[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [{ name: [...path, key].join('.'), value, ref: refs[key] as string }]
      : flatten(value, refs[key] as Tree, [...path, key])
  );

const colorTokens = flatten(tokens.color, vars.color).filter(
  ({ value }) => !value.includes('gradient')
);
const textRoles = Object.keys(tokens.text) as TextRole[];
const spaceSteps = Object.entries(tokens.space).filter(([key]) => key !== '0' && key !== 'px');

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Stack as='section' $gap={6}>
    <Stack $gap={3}>
      <Text variant='heading'>{title}</Text>
      <Divider />
    </Stack>
    {children}
  </Stack>
);

const DesignSystemPage = () => {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return (
    <Page>
      <Container>
        <Stack $gap='section'>
          <Stack $gap={4}>
            <Text variant='eyebrow'>src/design-system</Text>
            <Text variant='headline'>Dizaina sistēma</Text>
            <Text variant='lead' measure>
              Visi tokeni un komponentes vienā lapā. Mainot vērtības tokens.ts,
              izmaiņas redzamas šeit un visā vietnē.
            </Text>
          </Stack>

          <Section title='Krāsas'>
            <Grid $min='13rem' $gap={4}>
              {colorTokens.map(({ name, value, ref }) => (
                <Stack key={name} $gap={2}>
                  <Swatch style={{ background: ref }} />
                  <Text variant='label'>color.{name}</Text>
                  <Text variant='caption'>{value}</Text>
                </Stack>
              ))}
            </Grid>
          </Section>

          <Section title='Tipogrāfija'>
            <Stack $gap={8}>
              {textRoles.map((role) => (
                <Split key={role} $ratio={[0.3, 1.7]} $align='center' $gap={8} $stackBelow='md'>
                  <Stack $gap={1}>
                    <Text variant='label'>{role}</Text>
                    <Text variant='caption'>{tokens.text[role].size}</Text>
                  </Stack>
                  <Text variant={role} as='p'>
                    Ainavas, kas izskatās dabiski un kalpo ilgi
                  </Text>
                </Split>
              ))}
            </Stack>
          </Section>

          <Section title='Atstarpes (space)'>
            <Stack $gap={3}>
              {spaceSteps.map(([step, value]) => (
                <Inline key={step} $gap={4} $wrap={false}>
                  <StepLabel variant='label'>space[{step}]</StepLabel>
                  <SpaceBar style={{ width: value }} />
                  <Text variant='caption'>{value}</Text>
                </Inline>
              ))}
            </Stack>
          </Section>

          <Section title='Rādiusi un ēnas'>
            <Inline $gap={8}>
              {Object.keys(tokens.radius).map((key) => (
                <Stack key={key} $gap={2} $align='center'>
                  <Tile style={{ borderRadius: radius[key as keyof typeof radius] }} />
                  <Text variant='caption'>radius.{key}</Text>
                </Stack>
              ))}
              {(['sm', 'md', 'lg', 'lift'] as const).map((key) => (
                <Stack key={key} $gap={2} $align='center'>
                  <Tile style={{ boxShadow: shadow[key], background: color.bg.surface }} />
                  <Text variant='caption'>shadow.{key}</Text>
                </Stack>
              ))}
            </Inline>
          </Section>

          <Section title='Darbības'>
            <Stack $gap={6}>
              <Inline $gap={4}>
                <ButtonLink href='#' $variant='primary'>
                  Primary
                </ButtonLink>
                <ButtonLink href='#' $variant='secondary'>
                  Secondary
                </ButtonLink>
                <ButtonLink href='#' $variant='primary' $size='sm'>
                  Primary sm
                </ButtonLink>
                <Button type='button' disabled>
                  Disabled
                </Button>
                <TextLink href='#'>Text link</TextLink>
                <TextLink href='#' $arrow='back'>
                  Back link
                </TextLink>
              </Inline>
              <DarkPanel>
                <Inline $gap={4}>
                  <ButtonLink href='#' $variant='light'>
                    Light
                  </ButtonLink>
                  <ButtonLink href='#' $variant='inverse'>
                    Inverse
                  </ButtonLink>
                  <TextLink href='#' $tone='inverse'>
                    Inverse link
                  </TextLink>
                </Inline>
              </DarkPanel>
              <Inline $gap={4}>
                <IconButton type='button' $variant='outline' aria-label='Outline'>
                  <IconGlyph aria-hidden='true'>×</IconGlyph>
                </IconButton>
                <IconButton type='button' $variant='glass' $size='lg' aria-label='Glass'>
                  <IconGlyph aria-hidden='true'>›</IconGlyph>
                </IconButton>
              </Inline>
            </Stack>
          </Section>

          <Section title='Virsmas un lauki'>
            <Split $gap={10}>
              <Surface>
                <Stack $gap={5}>
                  <Field>
                    <FieldLabel htmlFor='ds-name'>Vārds</FieldLabel>
                    <FieldInput id='ds-name' placeholder='Vārds, uzvārds' />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor='ds-error'>Ar kļūdu</FieldLabel>
                    <FieldInput id='ds-error' aria-invalid='true' defaultValue='nepareizi' />
                    <FieldMeta>
                      <FieldError>Lūdzu ievadi derīgu e-pastu.</FieldError>
                    </FieldMeta>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor='ds-message'>Ziņojums</FieldLabel>
                    <FieldTextarea id='ds-message' placeholder='Apraksti situāciju' />
                    <FieldMeta>
                      <FieldHint>0/1500</FieldHint>
                    </FieldMeta>
                  </Field>
                </Stack>
              </Surface>
              <Stack $gap={6}>
                <MediaFrame $ratio='4 / 3' />
                <Stack $gap={4}>
                  <Rule />
                  <Text variant='subheading'>Rule + subheading</Text>
                  <Text tone='muted'>MediaFrame (augšā) ir attēlu rāmis ar ielādes toni.</Text>
                </Stack>
              </Stack>
            </Split>
          </Section>
        </Stack>
      </Container>
    </Page>
  );
};

export default DesignSystemPage;

const Swatch = styled.div`
  height: ${space[16]};
  border: 1px solid ${color.border.subtle};
  border-radius: ${radius.md};
`;

const StepLabel = styled(Text)`
  width: 7rem;
  flex-shrink: 0;
`;

const SpaceBar = styled.div`
  height: ${space[3]};
  border-radius: ${radius.sm};
  background: ${color.accent.default};
`;

const Tile = styled.div`
  width: ${space[20]};
  height: ${space[20]};
  border: 1px solid ${color.border.default};
  background: ${color.accent.soft};
`;

const DarkPanel = styled.div`
  padding: ${space[8]};
  border-radius: ${radius.lg};
  background: ${color.gradient.inverse};
`;
