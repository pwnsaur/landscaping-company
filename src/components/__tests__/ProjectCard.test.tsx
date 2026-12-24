import React from 'react';

import { createMockProject } from '@/components/__mocks__/mockProject';
import ProjectCard from '@/components/ProjectCard';
import { render } from '@/utils/test-utils';

const mockProject = createMockProject();

describe('ProjectCard', () => {
  test('renders correctly', () => {
    const { getByText, asFragment } = render(
      <ProjectCard project={mockProject} priority={false} />
    );

    expect(getByText(mockProject.fields.title)).toBeInTheDocument();

    expect(asFragment()).toMatchSnapshot();
  });

  test('the link says the title once: the photo beside it adds no words of its own', () => {
    const { getByRole, container } = render(<ProjectCard project={mockProject} />);

    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    expect(getByRole('link')).toHaveAccessibleName(/^Fifteenth Project Projekts\s· 2023$/);
  });
});
