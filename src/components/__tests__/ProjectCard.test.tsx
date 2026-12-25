import React from 'react';

import { createMockProject } from '@/components/__mocks__/mockProject';
import ProjectCard from '@/components/ProjectCard';
import { render } from '@/utils/test-utils';

const mockProject = createMockProject();

describe('ProjectCard', () => {
  test('is one link to the project, with its title as a heading', () => {
    const { getAllByRole, getByRole } = render(<ProjectCard project={mockProject} />);

    expect(getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([`/projects/${mockProject.fields.slug}`]);
    expect(getByRole('heading')).toHaveTextContent(mockProject.fields.title);
  });

  test('the link says the title once: the photo beside it adds no words of its own', () => {
    const { getByRole, container } = render(<ProjectCard project={mockProject} />);

    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    expect(getByRole('link')).toHaveAccessibleName(/^Fifteenth Project Projekts\s· 2023$/);
  });
});
