import { Mosaic, MosaicItem } from '@/components/page/Mosaic';
import ProjectCard from '@/components/ProjectCard';
import { mosaicSpans } from '@/lib/mosaic';
import { categorySlug } from '@/lib/projects';
import type { TypeProject } from '@/types/contentfulTypes';

type ProjectMosaicProps = {
  projects: TypeProject[];
  /** All projects, at the top of their page: the first row loads at once, and covers shrink back into their cards. */
  isListing?: boolean;
};

/** Projects as an editorial photo grid. Inside `ProjectFilter` it re-arranges per category. */
const ProjectMosaic = ({ projects, isListing = false }: ProjectMosaicProps) => {
  const spans = mosaicSpans(projects.length);

  return (
    <Mosaic>
      {projects.map((project, index) => {
        const { category } = project.fields;
        const siblings = projects.filter((item) => item.fields.category === category);

        return (
          <MosaicItem
            key={project.sys.id}
            index={index}
            total={projects.length}
            own={{ index: siblings.indexOf(project), total: siblings.length }}
            data-category={category ? categorySlug(category) : ''}
          >
            <ProjectCard
              project={project}
              size={spans[index] === 4 ? 'md' : 'lg'}
              priority={isListing && index === 0}
              eager={isListing && index === 1}
              isListing={isListing}
            />
          </MosaicItem>
        );
      })}
    </Mosaic>
  );
};

export default ProjectMosaic;
