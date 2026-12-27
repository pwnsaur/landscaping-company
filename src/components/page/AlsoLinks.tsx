import { Stack, Text, TextLink } from '@/design-system';

type AlsoLinksProps = {
  label: string;
  links: { id: string; label: string; href: string }[];
};

/** Related pages: a small label with the links under it, one per line, as on the services page. */
const AlsoLinks = ({ label, links }: AlsoLinksProps) =>
  links.length > 0 && (
    <Stack as='nav' gap='same' align='start' aria-label={label}>
      <Text variant='eyebrow' tone='subtle'>
        {label}
      </Text>
      {links.map(({ id, label: name, href }) => (
        <TextLink key={id} href={href} arrow='none'>
          {name}
        </TextLink>
      ))}
    </Stack>
  );

export default AlsoLinks;
