import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import styled from 'styled-components';

import Logo from '@/components/brand/Logo';
import { BranchPicture } from '@/components/landscape/Branch';
import Meadow from '@/components/meadow/Meadow';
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
  fieldPlaceholder,
  FieldTextarea,
  FilterCount,
  FilterOption,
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
  TextButton,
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
  title: 'Design system',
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

const colorGroups = ['bg', 'text', 'border', 'action', 'accent', 'focus', 'scene'] as const;
const swatches = (themeColors: Tree) =>
  flatten(themeColors, vars.color).filter(({ name }) =>
    colorGroups.some((group) => name.startsWith(`${group}.`))
  );

const textRoles = Object.keys(tokens.text) as TextRole[];
const spaceSteps = Object.entries(tokens.space).filter(([key]) => key !== '0' && key !== 'px');
const iconNames = Object.keys(iconPaths) as IconName[];

const Section = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <Stack as='section' gap='close'>
    <Stack gap='same'>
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
  <Grid min='11rem' gap='close' rowGap='close'>
    {swatches(colors).map(({ name, ref }) => (
      <Stack key={name} gap='same'>
        <Swatch style={{ background: ref }} />
        <Text variant='small' tone='primary'>
          color.{name}
        </Text>
      </Stack>
    ))}
  </Grid>
);

/** The same set of components, so light and inverse can be compared side by side. */
const Actions = () => (
  <Stack gap='close'>
    <Stack gap='same'>
      <Text variant='eyebrow'>Eyebrow</Text>
      <Text variant='title' as='p'>
        A heading on this surface
      </Text>
      <Text tone='muted'>Text, links and buttons adapt to the theme on their own.</Text>
    </Stack>
    <Inline gap='close'>
      <ButtonLink href='#'>Primary</ButtonLink>
      <ButtonLink href='#' size='sm'>
        Small
      </ButtonLink>
      <Button type='button' disabled>
        Disabled
      </Button>
    </Inline>
    <Inline role='group' aria-label='Filter example' gap='close'>
      <FilterOption aria-pressed='true'>
        All <FilterCount>15</FilterCount>
      </FilterOption>
      <FilterOption aria-pressed='false'>
        Planting <FilterCount>4</FilterCount>
      </FilterOption>
    </Inline>
    <Inline gap='close'>
      <TextLink href='#'>Text link</TextLink>
      <TextLink href='#' arrow='back'>
        Back link
      </TextLink>
      <TextLink href='https://www.openstreetmap.org' arrow='out'>
        Another site
      </TextLink>
      <TextButton>Something here</TextButton>
    </Inline>
    <Inline gap='same'>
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
          <Stack gap='close'>
            <Text variant='eyebrow'>src/design-system</Text>
            <Text variant='headline' measure>
              Design system
            </Text>
            <Text variant='lead' measure>
              Every token and component on one page. Change a value in tokens.ts and it
              updates here and across the site.
            </Text>
          </Stack>

          <Section
            title='Brand'
            note='The logo is live text in the display font with a leaf as the dot of the “i” (src/components/brand). Favicon: src/app/icon.svg; npm run icons regenerates the raster versions.'
          >
            <Split gap='next' stackBelow='md'>
              <Panel>
                <Inline gap='next' align='end'>
                  <Logo size='lg' />
                  <Logo />
                </Inline>
              </Panel>
              <InversePanel>
                <Inline gap='next' align='end'>
                  <Logo size='lg' />
                  <Logo />
                </Inline>
              </InversePanel>
            </Split>
          </Section>

          <Section
            title='Themes'
            note='theme.inverse redefines the colour tokens on an element and everything inside it. Components have no “dark” variants.'
          >
            <Split gap='next' stackBelow='md'>
              <Panel>
                <Actions />
              </Panel>
              <InversePanel>
                <Actions />
              </InversePanel>
            </Split>
          </Section>

          <Section
            title='Branch'
            note='Resting: no page shows it at the moment. What it wears at each time of year (landscape/growBranch).'
          >
            <Grid min='24rem' gap='next'>
              {(['spring', 'summer', 'autumn', 'winter'] as const).map((season) => (
                <Stack key={season} gap='same'>
                  <BranchPicture season={season} />
                  <Text variant='small' tone='subtle'>
                    {season}
                  </Text>
                </Stack>
              ))}
            </Grid>
          </Section>

          <Section title='Colour'>
            <Stack gap='next'>
              <Swatches colors={tokens.color} />
              <InversePanel>
                <Stack gap='close'>
                  <Text variant='label'>theme.inverse</Text>
                  <Swatches colors={themes.inverse} />
                </Stack>
              </InversePanel>
            </Stack>
          </Section>

          <Section
            title='Typography'
            note='Sizes scale fluidly between 360px and 1280px wide screens. Text measure caps the line length per role. The sample uses Latvian to show diacritics.'
          >
            <Stack gap='next'>
              <Stack gap='same'>
                <Text variant='small'>
                  Check before changing a font: marks centred over Ā Ē Ī Ū, no dot under the
                  macron of ī, comma below Ģ Ķ Ļ Ņ, and Cyrillic in the same typeface.
                </Text>
                <Text variant='headline' as='p'>
                  Ā Ē Ī Ū ā ē ī ū Č Š Ž Ģ Ķ Ļ Ņ ģ ķ ļ ņ
                </Text>
                <Text variant='headline' as='p' lang='ru'>
                  Ландшафты, ёлки, цветущий луг
                </Text>
              </Stack>
              {textRoles.map((role) => (
                <Split key={role} ratio={[0.35, 1.65]} align='center' gap='next' stackBelow='md'>
                  <Stack gap='same'>
                    <Text variant='label'>{role}</Text>
                    <Text variant='small'>measure {tokens.text[role].measure}</Text>
                  </Stack>
                  <Text variant={role} as='p' measure>
                    Ainavas, kas izskatās dabiski un kalpo ilgi: ā ē ī ū č ģ ķ ļ ņ š ž
                  </Text>
                </Split>
              ))}
            </Stack>
          </Section>

          <Section
            title='Meadow'
            note='Drawn on a canvas in src/components/meadow; plants, heights and colours per scene are in scenes.ts. The home hero uses the “hero” scene, the footer below uses “footer”. Move the pointer through it.'
          >
            <MeadowSample>
              <Meadow scene='footer' />
            </MeadowSample>
          </Section>

          <Section
            title='Distance'
            note='How far things stand from each other says how much they have to do with each other. The only gaps between things; `space` is for the inside of one element.'
          >
            <Stack gap='close'>
              {Object.entries({ ...tokens.distance, section: tokens.layout.section }).map(([step, value]) => (
                <Inline key={step} wrap={false}>
                  <StepLabel variant='label'>{step}</StepLabel>
                  <SpaceBar style={{ width: value }} />
                </Inline>
              ))}
            </Stack>
          </Section>

          <Section title='Space'>
            <Stack gap='same'>
              {spaceSteps.map(([step, value]) => (
                <Inline key={step} gap='close' wrap={false}>
                  <StepLabel variant='label'>space[{step}]</StepLabel>
                  <SpaceBar style={{ width: value }} />
                  <Text variant='small'>{value}</Text>
                </Inline>
              ))}
            </Stack>
          </Section>

          <Section title='Radius, shadow, icons'>
            <Stack gap='next'>
              <Inline gap='next'>
                {Object.keys(tokens.radius).map((key) => (
                  <Stack key={key} gap='same' align='center'>
                    <Tile style={{ borderRadius: radius[key as keyof typeof radius] }} />
                    <Text variant='small'>radius.{key}</Text>
                  </Stack>
                ))}
                {(['sm', 'md', 'lg', 'lift'] as const).map((key) => (
                  <Stack key={key} gap='same' align='center'>
                    <Tile style={{ boxShadow: shadow[key], background: color.bg.surface }} />
                    <Text variant='small'>shadow.{key}</Text>
                  </Stack>
                ))}
              </Inline>
              <Inline gap='next'>
                {iconNames.map((name) => (
                  <Stack key={name} gap='same' align='center'>
                    <IconSample>
                      <Icon name={name} />
                    </IconSample>
                    <Text variant='small'>{name}</Text>
                  </Stack>
                ))}
              </Inline>
            </Stack>
          </Section>

          <Section title='Surfaces and fields'>
            <Split gap='next'>
              <Surface>
                <Stack gap='close'>
                  <Field>
                    <FieldInput id='ds-name' placeholder={fieldPlaceholder('Name', true)} required />
                    <FieldMeta>
                      <FieldLabel htmlFor='ds-name'>Name</FieldLabel>
                    </FieldMeta>
                  </Field>
                  <Field>
                    <FieldInput id='ds-error' aria-invalid='true' defaultValue='not-an-email' />
                    <FieldMeta>
                      <FieldLabel htmlFor='ds-error'>With an error</FieldLabel>
                      <FieldError>Please enter a valid email address.</FieldError>
                    </FieldMeta>
                  </Field>
                  <Field>
                    <FieldTextarea id='ds-message' placeholder='Message' />
                    <FieldMeta>
                      <FieldLabel htmlFor='ds-message'>Message</FieldLabel>
                      <FieldHint>3810/4000</FieldHint>
                    </FieldMeta>
                  </Field>
                </Stack>
              </Surface>
              <Stack gap='close'>
                <MediaFrame ratio='4 / 3' />
                <Stack gap='close'>
                  <Rule />
                  <Text variant='subheading'>Rule + subheading</Text>
                  <Text tone='muted'>MediaFrame (above) frames images and shows a tone while they load.</Text>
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

const MeadowSample = styled.div`
  height: 9rem;
  border-bottom: 1px solid ${color.border.subtle};
`;
