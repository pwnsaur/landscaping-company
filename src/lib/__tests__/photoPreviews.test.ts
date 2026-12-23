import { pictureOnly } from '@/lib/photoPreviews';
import { previewKey } from '@/utils/photoPreviews';

const chunk = (name: string, content: string) => {
  const size = Buffer.alloc(4);
  size.writeUInt32LE(content.length);
  return Buffer.concat([Buffer.from(name), size, Buffer.from(content), Buffer.alloc(content.length % 2)]);
};

const webp = (...chunks: Buffer[]) => {
  const body = Buffer.concat([Buffer.from('WEBP'), ...chunks]);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  return Buffer.concat([Buffer.from('RIFF'), size, body]);
};

describe('photo previews', () => {
  test('keep the picture and drop the colour profile', () => {
    const picture = chunk('VP8 ', 'picture');
    const file = webp(chunk('VP8X', 'flags'), chunk('ICCP', 'a long colour profile'), picture);
    expect(pictureOnly(file)).toEqual(webp(picture));
  });

  test('are skipped when the file is something else', () => {
    expect(pictureOnly(Buffer.from('<html>Not found</html>'))).toBeNull();
  });

  test('are found by the asset, whatever the file is called', () => {
    expect(previewKey('https://images.ctfassets.net/space/asset/version/name.jpg')).toBe('asset');
  });
});
