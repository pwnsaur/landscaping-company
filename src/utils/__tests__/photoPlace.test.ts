import { type Place, type Rect, wayBetween, wholePhoto } from '../photoPlace';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };

/** A card on the listing: the photo is a little larger than its frame and has drifted down. */
const card: Place = {
  box: { left: 640, top: 130, width: 600, height: 450 },
  cut: NONE,
  corner: 12,
  photo: wholePhoto({ left: 617.5, top: 120, width: 645, height: 483.75 }, 1.5),
};

/** The cover of the project: as wide as the screen, shown as wide as the text. */
const cover: Place = {
  box: { left: 0, top: 380, width: 1280, height: 688 },
  cut: { ...NONE, left: 32, right: 32 },
  corner: 12,
  photo: wholePhoto({ left: 0, top: 380, width: 1280, height: 688 }, 1.5),
};

const numbers = (value: string) => (value.match(/-?[\d.]+/g) ?? []).map(Number);

/** Where the whole photo is on the screen, going by a picture of a page that is moved by `transform`. */
const photoIn = (pictured: Place, transform: string, arrival: Rect) => {
  const [x, y, scale] = numbers(transform) as [number, number, number];
  return {
    left: arrival.left + x + (pictured.photo.left - pictured.box.left) * scale,
    top: arrival.top + y + (pictured.photo.top - pictured.box.top) * scale,
    width: pictured.photo.width * scale,
  };
};

const expectSame = (a: Record<string, number>, b: Record<string, number>) => {
  for (const side of ['left', 'top', 'width']) expect(a[side]).toBeCloseTo(b[side]!, 0);
};

describe('wholePhoto', () => {
  test('sticks out at the sides of an upright frame and above and below a wide one', () => {
    expect(wholePhoto({ left: 10, top: 0, width: 200, height: 200 }, 1.5)).toEqual({ left: -40, top: 0, width: 300, height: 200 });
    expect(wholePhoto({ left: 0, top: 0, width: 300, height: 100 }, 1.5)).toEqual({ left: 0, top: -50, width: 300, height: 200 });
  });
});

describe.each([
  ['into a project', card, cover],
  ['and back out', cover, card],
])('the way %s', (_, from, to) => {
  const way = wayBetween(from, to);
  const still = 'translate(0px, 0px) scale(1)';

  test('sets off where the photo is', () => {
    expectSame(photoIn(from, way['--photo-old-from'], to.box), from.photo);
  });

  test('both pictures of the photo lie on top of each other from start to end', () => {
    expectSame(photoIn(to, way['--photo-new-from'], to.box), from.photo);
    expectSame(photoIn(from, way['--photo-old-to'], to.box), to.photo);
    expectSame(photoIn(to, still, to.box), to.photo);
  });

  test('the frame goes from what was seen to what will be seen', () => {
    const seen = ({ box, cut }: Place) => [
      box.top + cut.top - to.box.top,
      to.box.left + to.box.width - (box.left + box.width - cut.right),
      to.box.top + to.box.height - (box.top + box.height - cut.bottom),
      box.left + cut.left - to.box.left,
    ];
    expect(numbers(way['--photo-frame-from'])).toEqual([...seen(from), 12]);
    expect(numbers(way['--photo-frame-to'])).toEqual([...seen(to), 12]);
  });
});
