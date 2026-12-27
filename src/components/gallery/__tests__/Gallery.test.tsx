import Gallery from '@/components/gallery/Gallery';
import PhotoViewer from '@/components/gallery/PhotoViewer';
import ProjectCover from '@/components/projects/ProjectCover';
import { fireEvent, render, screen, waitFor } from '@/utils/test-utils';

import { createMockAsset } from '../../__mocks__/mockAsset';

const asset = createMockAsset();
const photo = (id: string, description?: string) =>
  ({ ...asset, sys: { ...asset.sys, id }, fields: { ...asset.fields, description } }) as typeof asset;

const setup = (images = [photo('1'), photo('2')], cover = photo('cover')) =>
  render(
    <PhotoViewer cover={cover} images={images} label='Dārzs Ādažos'>
      <ProjectCover morphName='project-darzs' />
      <Gallery />
    </PhotoViewer>
  );

const button = (name: string) => screen.getByRole('button', { name });

describe('The photos of a project', () => {
  test('alt text comes from the label, or the asset description when there is one', () => {
    setup([photo('1'), photo('2', 'Bruģēts celiņš')]);

    expect(screen.getByAltText('Dārzs Ādažos, foto 2 no 3')).toBeInTheDocument();
    expect(screen.getByAltText('Bruģēts celiņš')).toBeInTheDocument();
    // The button's own name replaces what is inside it, so it says what the photo shows, too.
    expect(button('Atvērt attēlu 3 no 3: Bruģēts celiņš')).toBeInTheDocument();
  });

  test('a photo on its own has the whole row on a desktop, and asks for a file that wide', () => {
    setup([photo('1')]);
    expect(screen.getByAltText('Dārzs Ādažos, foto 2 no 2')).toHaveAttribute('sizes', expect.stringMatching(/96vw, 75rem$/));
  });

  test('a photo opens the viewer where it is and locks page scrolling', () => {
    setup();
    fireEvent.click(button('Atvērt attēlu 3 no 3'));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
  });

  test('the cover is the first photo in the viewer', () => {
    setup();
    fireEvent.click(button('Atvērt attēlu 1 no 3'));

    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  test('a cover that is among the photos as well is shown once', () => {
    setup([photo('1'), photo('cover')]);

    expect(screen.getAllByRole('button', { name: /^Atvērt attēlu/ })).toHaveLength(2);
  });

  test('closing returns focus to the photo shown last', async () => {
    setup();
    fireEvent.click(button('Atvērt attēlu 1 no 3'));
    fireEvent.click(button('Nākamais attēls'));
    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(button('Atvērt attēlu 2 no 3')).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });
});
