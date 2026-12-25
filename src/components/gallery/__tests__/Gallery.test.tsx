import Gallery from '@/components/gallery/Gallery';
import { fireEvent, render, screen, waitFor } from '@/utils/test-utils';

import { createMockAsset } from '../../__mocks__/mockAsset';

const asset = createMockAsset();
const assets = [asset, { ...asset, sys: { ...asset.sys, id: '2' } }];

describe('Gallery', () => {
  test('every photo is a button that says it opens something', () => {
    render(<Gallery images={assets} label='Dārzs Ādažos' />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(assets.length);
    for (const button of buttons) expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('alt text comes from the label, or the asset description when there is one', () => {
    const described = { ...asset, sys: { ...asset.sys, id: '3' }, fields: { ...asset.fields, description: 'Bruģēts celiņš' } } as typeof asset;
    render(<Gallery images={[...assets, described]} label='Dārzs Ādažos' />);

    expect(screen.getByAltText('Dārzs Ādažos, foto 1 no 3')).toBeInTheDocument();
    expect(screen.getByAltText('Bruģēts celiņš')).toBeInTheDocument();
    // The button's own name replaces what is inside it, so it says what the photo shows, too.
    expect(screen.getByRole('button', { name: 'Atvērt attēlu 3 no 3: Bruģēts celiņš' })).toBeInTheDocument();
  });

  test('a thumbnail opens the viewer at that photo and locks page scrolling', () => {
    render(<Gallery images={assets} label='Dārzs' />);
    fireEvent.click(screen.getByRole('button', { name: 'Atvērt attēlu 2 no 2' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
  });

  test('closing returns focus to the thumbnail of the photo shown last', async () => {
    render(<Gallery images={assets} label='Dārzs' />);
    fireEvent.click(screen.getByRole('button', { name: 'Atvērt attēlu 1 no 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Nākamais attēls' }));
    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Atvērt attēlu 2 no 2' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });
});
