import { createRobin } from '@/components/planting/robin';

describe('createRobin', () => {
  it('comes before a visitor scrolls on, and stays', () => {
    const robin = createRobin();
    expect(robin.at(0).near).toBe(0);
    expect(robin.at(1000).isFlying).toBe(true);
    expect(robin.at(2000)).toMatchObject({ near: 1, isFlying: false });
    expect(robin.at(60_000)).toMatchObject({ near: 1, isFlying: false });
  });

  it('leaves when startled and comes back', () => {
    const robin = createRobin({ isThere: true });
    expect(robin.at(0).near).toBe(1);
    robin.startle(100);
    expect(robin.at(900).isFlying).toBe(true);
    expect(robin.at(3000).near).toBe(0);
    robin.at(11_000);
    expect(robin.at(13_000)).toMatchObject({ near: 1, isFlying: false });
  });
});
