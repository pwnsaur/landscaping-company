/** Call it once in a test file: jsdom can't animate. Gives what was started since the test began, and a way to let it end. */
export const setUpAnimations = () => {
  const running: { element: Element; frames: Keyframe[]; land: () => void; cancel: jest.Mock }[] = [];
  beforeEach(() => {
    running.length = 0;
    Element.prototype.animate = function (this: Element, frames) {
      let land = () => {};
      const finished = new Promise<void>((resolve) => (land = resolve));
      const cancel = jest.fn();
      running.push({ element: this, frames: frames as Keyframe[], land, cancel });
      return { finished, cancel } as unknown as Animation;
    };
  });
  afterEach(() => Reflect.deleteProperty(Element.prototype, 'animate'));
  return running;
};
