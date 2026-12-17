import type { Metadata } from 'next';

import ListingPageTemplate from '@/components/page/ListingPageTemplate';
import ProjectCard from '@/components/ProjectCard';
import ProjectFilter from '@/components/projects/ProjectFilter';
import { Grid, Reveal } from '@/design-system';
import { getProjects } from '@/lib/contentfulData';
import { categorySlug, getCategoryOptions } from '@/lib/projects';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Projekti',
  description:
    'Realizēti ainavu projekti — privāti pagalmi, ceļi un apzaļumošana. Ieskatieties mūsu darbos.',
  path: '/projects',
});

export const revalidate = 900;

const ProjectsPage = async () => {
  const projects = await getProjects();

  return (
    <ListingPageTemplate
      eyebrow='Projekti'
      title='Piemēri ar reāliem teritoriju pārveidojumiem'
      lead='No privātiem pagalmiem līdz lielākām teritorijām. Katrs projekts tiek pielāgots vietai, lietojumam un ilgtermiņa uzturēšanai.'
      items={projects}
      renderItem={(project, index) => (
        <ProjectCard key={project.sys.id} project={project} priority={index === 0} />
      )}
      content={
        <ProjectFilter categories={getCategoryOptions(projects)} total={projects.length}>
          <Grid>
            {projects.map((project, index) => (
              <Reveal
                key={project.sys.id}
                data-category={project.fields.category ? categorySlug(project.fields.category) : ''}
              >
                <ProjectCard project={project} priority={index === 0} />
              </Reveal>
            ))}
          </Grid>
        </ProjectFilter>
      }
      emptyStateText='Pašlaik projektu galerija tiek papildināta. Ja vēlies redzēt līdzīgus darbus, sazinieties ar mums.'
      cta={{
        title: 'Nepieciešams līdzīgs risinājums?',
        text: 'Apraksti situāciju un sagatavosim ieteicamo darbu plānu.',
        href: '/contacts',
        label: 'Sazināties',
      }}
    />
  );
};

export default ProjectsPage;
