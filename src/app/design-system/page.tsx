import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import styled from 'styled-components';

import Logo from '@/components/brand/Logo';
import {
  Button,
  ButtonLink,
  Chip,
  ChipCount,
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
  Icon,
  IconButton,
  iconPaths,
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
  theme,
  themes,
  tokens,
  vars,
} from '@/design-system';
import type { IconName, TextRole } from '@/design-system';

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

const flatten = (
  tree: Tree,
  refs: Tree,
  path: string[] = []
): { name: string; value: string; ref: string }[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [{ name: [...path, key].join('.'), value, ref: refs[key] as string }]
      : flatten(value, refs[key] as Tree, [...path, key])
  );

const colorGroups = ['bg', 'text', 'border', 'action', 'accent', 'focus'] as const;
const swatches = (themeColors: Tree) =>
  flatten(themeColors, vars.color).filter(({ name }) =>
    colorGroups.some((group) => name.startsWith(`${group}.`))
  );

const textRoles = Object.keys(tokens.text) as TextRole[];
const spaceSteps = Object.entries(tokens.space).filter(([key]) => key !== '0' && key !== 'px');
const iconNames = Object.keys(iconPaths) as IconName[];

const Section = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <Stack as='section' gap={6}>
    <Stack gap={3}>
      <Text variant='heading'>{title}</Text>
      {note && (
        <Text variant='small' measure>
          {note}
        </Text>
      )}
      <Divider />
    </Stack>
    {children}
  </Stack>
);

const Swatches = ({ colors }: { colors: Tree }) => (
  <Grid min='11rem' gap={4} rowGap={6}>
    {swatches(colors).map(({ name, ref }) => (
      <Stack key={name} gap={2}>
        <Swatch style={{ background: ref }} />
        <Text variant='caption' tone='primary'>
          color.{name}
        </Text>
      </Stack>
    ))}
  </Grid>
);

/** The same set of components, so light and inverse can be compared side by side. */
const Actions = () => (
  <Stack gap={6}>
    <Stack gap={2}>
      <Text variant='eyebrow'>Eyebrow</Text>
      <Text variant='title' as='p'>
        Virsraksts uz šīs virsmas
      </Text>
      <Text tone='muted'>Teksts, saites un pogas paši pielāgojas tēmai.</Text>
    </Stack>
    <Inline gap={4}>
      <ButtonLink href='#'>Primary</ButtonLink>
      <ButtonLink href='#' variant='secondary'>
        Secondary
      </ButtonLink>
      <ButtonLink href='#' size='sm'>
        Small
      </ButtonLink>
      <Button type='button' disabled>
        Disabled
      </Button>
    </Inline>
    <Inline role='group' aria-label='Chip piemērs' gap={2}>
      <Chip aria-pressed='true'>
        Visi <ChipCount>15</ChipCount>
      </Chip>
      <Chip aria-pressed='false'>
        Apstādījumi <ChipCount>4</ChipCount>
      </Chip>
    </Inline>
    <Inline gap={6}>
      <TextLink href='#'>Text link</TextLink>
      <TextLink href='#' arrow='back'>
        Back link
      </TextLink>
    </Inline>
    <Inline gap={3}>
      <IconButton type='button' aria-label='Outline'>
        <Icon name='close' />
      </IconButton>
      <IconButton type='button' variant='glass' size='lg' aria-label='Glass'>
        <Icon name='chevronRight' />
      </IconButton>
      <IconButton type='button' variant='ghost' size='sm' aria-label='Ghost'>
        <Icon name='close' />
      </IconButton>
    </Inline>
  </Stack>
);

const DesignSystemPage = () => {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return (
    <Page>
      <Container>
        <Stack gap='section'>
          <Stack gap={4}>
            <Text variant='eyebrow'>src/design-system</Text>
            <Text variant='headline' measure>
              Dizaina sistēma
            </Text>
            <Text variant='lead' measure>
              Visi tokeni un komponentes vienā lapā. Mainot vērtības tokens.ts, izmaiņas
              redzamas šeit un visā vietnē.
            </Text>
          </Stack>

          <Section
            title='Zīmols'
            note='Logo ir dzīvs teksts displeja fontā ar lapu “i” punkta vietā (src/components/brand). Favikona: src/app/icon.svg, rastra versijas ģenerē npm run icons.'
          >
            <Split gap={8} stackBelow='md'>
              <Panel>
                <Inline gap={8} align='end'>
                  <Logo size='lg' />
                  <Logo />
                </Inline>
              </Panel>
              <InversePanel>
                <Inline gap={8} align='end'>
                  <Logo size='lg' />
                  <Logo />
                </Inline>
              </InversePanel>
            </Split>
          </Section>

          <Section
            title='Tēmas'
            note='theme.inverse pārdefinē krāsu tokenus elementā un visā tā saturā. Komponentēm nav “tumšo” variantu.'
          >
            <Split gap={8} stackBelow='md'>
              <Panel>
                <Actions />
              </Panel>
              <InversePanel>
                <Actions />
              </InversePanel>
            </Split>
          </Section>

          <Section title='Krāsas'>
            <Stack gap={8}>
              <Swatches colors={tokens.color} />
              <InversePanel>
                <Stack gap={5}>
                  <Text variant='label'>theme.inverse</Text>
                  <Swatches colors={themes.inverse} />
                </Stack>
              </InversePanel>
            </Stack>
          </Section>

          <Section
            title='Tipogrāfija'
            note='Izmēri ir plūstoši starp 360px un 1280px platu ekrānu. Text measure ierobežo rindas garumu katrai lomai.'
          >
            <Stack gap={8}>
              {textRoles.map((role) => (
                <Split key={role} ratio={[0.35, 1.65]} align='center' gap={8} stackBelow='md'>
                  <Stack gap={1}>
                    <Text variant='label'>{role}</Text>
                    <Text variant='caption'>measure {tokens.text[role].measure}</Text>
                  </Stack>
                  <Text variant={role} as='p' measure>
                    Ainavas, kas izskatās dabiski un kalpo ilgi gadiem
                  </Text>
                </Split>
              ))}
            </Stack>
          </Section>

          <Section title='Atstarpes (space)'>
            <Stack gap={3}>
              {spaceSteps.map(([step, value]) => (
                <Inline key={step} gap={4} wrap={false}>
                  <StepLabel variant='label'>space[{step}]</StepLabel>
                  <SpaceBar style={{ width: value }} />
                  <Text variant='caption'>{value}</Text>
                </Inline>
              ))}
            </Stack>
          </Section>

          <Section title='Rādiusi, ēnas, ikonas'>
            <Stack gap={8}>
              <Inline gap={8}>
                {Object.keys(tokens.radius).map((key) => (
                  <Stack key={key} gap={2} align='center'>
                    <Tile style={{ borderRadius: radius[key as keyof typeof radius] }} />
                    <Text variant='caption'>radius.{key}</Text>
                  </Stack>
                ))}
                {(['sm', 'md', 'lg', 'lift'] as const).map((key) => (
                  <Stack key={key} gap={2} align='center'>
                    <Tile style={{ boxShadow: shadow[key], background: color.bg.surface }} />
                    <Text variant='caption'>shadow.{key}</Text>
                  </Stack>
                ))}
              </Inline>
              <Inline gap={8}>
                {iconNames.map((name) => (
                  <Stack key={name} gap={2} align='center'>
                    <IconSample>
                      <Icon name={name} />
                    </IconSample>
                    <Text variant='caption'>{name}</Text>
                  </Stack>
                ))}
              </Inline>
            </Stack>
          </Section>

          <Section title='Virsmas un lauki'>
            <Split gap={10}>
              <Surface>
                <Stack gap={5}>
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
              <Stack gap={6}>
                <MediaFrame ratio='4 / 3' />
                <Stack gap={4}>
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
  height: ${space[12]};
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

const IconSample = styled.div`
  display: grid;
  place-items: center;
  width: ${space[12]};
  height: ${space[12]};
  border: 1px solid ${color.border.subtle};
  border-radius: ${radius.md};
  color: ${color.text.strong};
  font-size: ${vars.text.heading.size};
`;

const Panel = styled.div`
  padding: ${space[8]};
  border: 1px solid ${color.border.subtle};
  border-radius: ${radius.lg};
  background: ${color.bg.canvas};
`;

const InversePanel = styled(Panel)`
  ${theme.inverse}
  background: ${color.gradient.deep};
`;
