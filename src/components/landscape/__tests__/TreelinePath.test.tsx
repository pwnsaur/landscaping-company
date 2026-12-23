import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';

import { type Treeline, treelinePath } from '@/components/landscape/treeline';
import TreelinePath from '@/components/landscape/TreelinePath';
import { render } from '@/utils/test-utils';

jest.mock('../treeline', () => {
  const real = jest.requireActual('../treeline');
  return { ...real, treelinePath: jest.fn(real.treelinePath) };
});

const line: Treeline = { seed: 3, land: 300, roll: 20, trees: [8, 20], clearings: 0.5 };

describe('TreelinePath', () => {
  afterEach(() => jest.restoreAllMocks());

  test('leaves the drawing from the server as it is', async () => {
    const complain = jest.spyOn(console, 'error').mockImplementation(() => {});
    const page = document.createElement('div');
    page.innerHTML = '<svg><path d="M0 0V1"></path></svg>';

    const root = await act(async () =>
      hydrateRoot(
        page,
        <svg>
          <TreelinePath line={line} />
        </svg>
      )
    );
    expect(page.querySelector('path')).toHaveAttribute('d', 'M0 0V1');
    expect(treelinePath).not.toHaveBeenCalled();
    expect(complain).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  test('draws it on a page opened from another one', () => {
    const { container } = render(
      <svg>
        <TreelinePath line={line} />
      </svg>
    );
    expect(container.querySelector('path')).toHaveAttribute('d', treelinePath(line));
  });
});
