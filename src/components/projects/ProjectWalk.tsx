import styled, { css } from 'styled-components';

import ProjectCard from '@/components/ProjectCard';
import { layout, media, Reveal, space } from '@/design-system';
import { categorySlug } from '@/lib/projects';
import { walkPlaces, type WalkPlace } from '@/lib/walk';
import type { ListedProject } from '@/types/contentfulTypes';

/**
 * All projects, as a walk: photos on either side of the way, now one, now two, with room between.
 * Only place and size change: all are links of the same kind, so none may look like something
 * else or something more. Inside `ProjectFilter` one category forms a short walk of its own.
 */
const ProjectWalk = ({ projects }: { projects: ListedProject[] }) => {
  const places = walkPlaces(projects.length);

  return (
    <Way>
      {projects.map((project, index) => {
        const { category } = project.fields;
        const siblings = projects.filter((item) => item.fields.category === category);
        const ownIndex = siblings.indexOf(project);

        return (
          <Stop
            key={project.sys.id}
            $place={places[index]!}
            $own={walkPlaces(siblings.length)[ownIndex]!}
            $isFirst={index === 0}
            $isFirstOfOwn={ownIndex === 0}
            data-category={category ? categorySlug(category) : ''}
          >
            <ProjectCard project={project} size='lg' priority={index === 0} eager={index === 1} isListing />
          </Stop>
        );
      })}
    </Way>
  );
};

export default ProjectWalk;

const Way = styled.div`
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  row-gap: ${layout.section};
`;

type Spot = {
  /** Grid columns, of twelve. */
  wide: string;
  phone: string;
  ratio: string;
  /** Stands lower than its neighbour. */
  isLow?: boolean;
};

const SPOTS: Record<WalkPlace, Spot> = {
  clearing: { wide: '3 / 11', phone: '1 / 13', ratio: '3 / 2' },
  nook: { wide: '1 / 6', phone: '1 / 12', ratio: '1', isLow: true },
  lawn: { wide: '7 / 13', phone: '2 / 13', ratio: '4 / 3' },
  terrace: { wide: '1 / 7', phone: '1 / 12', ratio: '4 / 3' },
  corner: { wide: '8 / 13', phone: '2 / 13', ratio: '1', isLow: true },
};

const standAt = (place: WalkPlace) => {
  const { wide, phone, ratio, isLow } = SPOTS[place];

  return css`
    --mosaic-ratio: ${ratio};
    grid-column: ${wide};
    padding-top: ${isLow ? space[24] : '0'};

    ${media.down('md')`
      --mosaic-ratio: 5 / 4;
      grid-column: ${phone};
      padding-top: 0;
    `}
  `;
};

/** The first photo is on the first screen, so it is simply there. */
const Stop = styled(Reveal)<{ $place: WalkPlace; $own: WalkPlace; $isFirst: boolean; $isFirstOfOwn: boolean }>`
  min-width: 0;
  ${({ $place }) => standAt($place)}
  ${({ $isFirst }) => $isFirst && '&& { animation: none; }'}

  [data-filtered] && {
    ${({ $own }) => standAt($own)}
    ${({ $isFirstOfOwn }) => $isFirstOfOwn && 'animation: none;'}
  }
`;
