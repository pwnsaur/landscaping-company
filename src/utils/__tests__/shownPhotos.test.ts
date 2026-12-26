import type * as ShownPhotos from '../shownPhotos';

const image = { currentSrc: 'http://localhost/card.avif', naturalWidth: 640 } as HTMLImageElement;

const openPage = () => {
  jest.resetModules();
  return jest.requireActual<typeof ShownPhotos>('../shownPhotos');
};

describe('photos already seen', () => {
  test('are still known after a reload, but no file stands in for them on the first page', () => {
    const before = openPage();
    before.noteShown('garden.jpg', image);
    expect(before.wasShown('garden.jpg')).toBe(true);
    window.dispatchEvent(new Event('pagehide'));

    const after = openPage();
    expect(after.wasShown('garden.jpg')).toBe(true);
    expect(after.wasShown('terrace.jpg')).toBe(false);
    expect(after.shownFile('garden.jpg')).toBeUndefined();
  });

  test('do without storage', () => {
    const blocked = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    const photos = openPage();
    expect(photos.wasShown('garden.jpg')).toBe(false);
    photos.noteShown('garden.jpg', image);
    expect(photos.wasShown('garden.jpg')).toBe(true);
    blocked.mockRestore();
  });
});
