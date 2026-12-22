import { BLOCKS } from '@contentful/rich-text-types';

import { createMockAsset } from '@/components/__mocks__/mockAsset';
import { TypeProject } from '@/types/contentfulTypes';


type MockProjectOverrides = {
  id?: string;
  slug?: string;
  title?: string;
  category?: string;
  services?: unknown[];
};

export const createMockProject = (overrides: MockProjectOverrides = {}): TypeProject => {
  return {
    sys: {
      id: overrides.id ?? '1',
      type: 'Entry',
      createdAt: '2023-04-27T12:00:00Z',
      updatedAt: '2023-04-27T12:00:00Z',
      contentType: {
        sys: {
          id: 'project',
        },
      },
    },
    fields: {
      title: overrides.title ?? 'Fifteenth Project',
      slug: overrides.slug ?? 'fifteenth-project',
      ...(overrides.category && { category: overrides.category }),
      ...(overrides.services && { services: overrides.services }),
      content: {
        nodeType: BLOCKS.DOCUMENT,
        data: {},
        content: [],
      },
      coverImage: createMockAsset(),
      date: '2023-04-27',
    },
    metadata: {
      tags: [],
    },
  } as unknown as TypeProject;
};
