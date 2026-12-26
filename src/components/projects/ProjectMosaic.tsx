import { Mosaic, MosaicItem } from '@/components/page/Mosaic';
import Unfolding from '@/components/page/Unfolding';
import ProjectCard from '@/components/ProjectCard';
import { mosaicSpans } from '@/lib/mosaic';
import type { ListedProject } from '@/types/contentfulTypes';

/** A few projects as an editorial photo grid, at the end of another page. */
const ProjectMosaic = ({ projects }: { projects: ListedProject[] }) => {
  const spans = mosaicSpans(projects.length);

  return (
    <Unfolding points='h3'>
      <Mosaic>
        {projects.map((project, index) => (
          <MosaicItem key={project.sys.id} index={index} total={projects.length}>
            <ProjectCard project={project} size={spans[index] === 4 ? 'md' : 'lg'} />
          </MosaicItem>
        ))}
      </Mosaic>
    </Unfolding>
  );
};

export default ProjectMosaic;
