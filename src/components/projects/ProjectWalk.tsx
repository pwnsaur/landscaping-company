import styled, { css } from 'styled-components';

import Meadow from '@/components/meadow/Meadow';
import ProjectCard from '@/components/ProjectCard';
import { layout, media, Reveal, space } from '@/design-system';
import { categorySlug } from '@/lib/projects';
import { walkPlaces, type WalkPlace } from '@/lib/walk';
import type { TypeProject } from '@/types/contentfulTypes';

/**
 * All projects, as a walk: a wide view you stop at, then photos on either side of the way, some
 * large, some alone, with room between. In front of the views grows grass in the colour of the
 * page, so they have no edge. Inside `ProjectFilter` the projects of one category form a short
 * walk of their own.
 */
const ProjectWalk = ({ projects }: { projects: TypeProject[] }) => {
  const places = walkPlaces(projects.length);

  return (
    <Way>
      {projects.map((project, index) => {
        const { category } = project.fields;
        const siblings = projects.filter((item) => item.fields.category === category);
        const place = places[index]!;
        const own = walkPlaces(siblings.length, { withVistas: false })[siblings.indexOf(project)]!;

        return (
          <Stop
            key={project.sys.id}
            $place={place}
            $own={own}
            data-category={category ? categorySlug(category) : ''}
          >
            <ProjectCard
              project={project}
              size={place === 'vista' ? 'vista' : 'lg'}
              foot={place === 'vista' && <Grass scene='page' />}
              priority={index === 0}
              eager={index === 1}
              isListing
            />
          </Stop>
        );
      })}
    </Way>
  );
};

export default ProjectWalk;

/** The page's twelve columns, with the margins beside them as columns too, for what runs from edge to edge. */
const Way = styled.div`
  display: grid;
  grid-template-columns:
    minmax(${layout.gutter}, 1fr)
    repeat(12, minmax(0, calc(${layout.containerWide} / 12)))
    minmax(${layout.gutter}, 1fr);
  row-gap: ${layout.section};
`;

type Spot = {
  /** Grid columns; the page's own are 2 to 14. */
  wide: string;
  phone: string;
  ratio: string;
  phoneRatio: string;
  /** Stands lower than its neighbour. */
  isLow?: boolean;
};

const SPOTS: Record<WalkPlace, Spot> = {
  vista: { wide: '1 / -1', phone: '1 / -1', ratio: '21 / 9', phoneRatio: '1' },
  clearing: { wide: '4 / 12', phone: '2 / 14', ratio: '3 / 2', phoneRatio: '3 / 2' },
  nook: { wide: '2 / 6', phone: '2 / 12', ratio: '1', phoneRatio: '1', isLow: true },
  lawn: { wide: '7 / 14', phone: '4 / 14', ratio: '3 / 2', phoneRatio: '5 / 4' },
  terrace: { wide: '2 / 9', phone: '2 / 12', ratio: '3 / 2', phoneRatio: '5 / 4' },
  corner: { wide: '10 / 14', phone: '4 / 14', ratio: '4 / 5', phoneRatio: '1', isLow: true },
};

const standAt = (place: WalkPlace) => {
  const { wide, phone, ratio, phoneRatio, isLow } = SPOTS[place];
  const isVista = place === 'vista';

  return css`
    --mosaic-ratio: ${ratio};
    --card-corner: ${isVista ? '0' : 'initial'};
    /* The view comes out of the morning mist and ends in the grass, grown or not. */
    --card-mist: ${isVista ? 'linear-gradient(transparent, black 24%, black 86%, transparent)' : 'none'};
    --card-inset: ${isVista
      ? `max(${layout.gutter}, (100% - ${layout.containerWide}) / 2)`
      : '0px'};
    grid-column: ${wide};
    padding-top: ${isLow ? space[32] : '0'};

    ${media.down('md')`
      --mosaic-ratio: ${phoneRatio};
      grid-column: ${phone};
      padding-top: 0;
    `}
  `;
};

const Grass = styled(Meadow)`
  position: absolute;
  bottom: -1px;
  left: 0;
  height: clamp(5.5rem, 15vw, 12rem);

  /* Kept in place, so it is still grown when the filter is taken off. */
  [data-filtered] & {
    visibility: hidden;
  }
`;

const Stop = styled(Reveal)<{ $place: WalkPlace; $own: WalkPlace }>`
  min-width: 0;
  ${({ $place }) => standAt($place)}

  [data-filtered] && {
    ${({ $own }) => standAt($own)}
  }
`;
