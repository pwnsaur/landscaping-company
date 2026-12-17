import CollectionCard from '@/components/cards/CollectionCard';
import { formatProjectDate } from '@/lib/projects';
import { TypeProject } from '@/types/contentfulTypes';
import { getAssetImageData } from '@/utils/contentfulAsset';

const ProjectCard = ({
  project,
  priority,
}: {
  project: TypeProject;
  priority: boolean;
}) => {
  const { coverImage, slug, title, excerpt, date, category } = project.fields;
  const coverImageData = getAssetImageData(coverImage);
  const fallbackExcerpt =
    excerpt ||
    'Risinājums, kur funkcionalitāte, kompozīcija un ilgtermiņa uzturēšana ir sabalansēta.';
  const meta = [category ?? 'Projekts', formatProjectDate(date, 'year')].filter(Boolean).join(' · ');

  return (
    <CollectionCard
      href={`/projects/${slug}`}
      image={
        coverImageData
          ? {
              src: coverImageData.src,
              alt: title,
            }
          : undefined
      }
      priority={priority}
      meta={meta}
      title={title}
      excerpt={fallbackExcerpt}
      actionLabel='Skatīt projektu'
    />
  );
};

export default ProjectCard;
