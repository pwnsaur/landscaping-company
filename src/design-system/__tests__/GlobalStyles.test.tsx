import { globalCss } from '../GlobalStyles';
import { cssVariables } from '../vars';

describe('GlobalStyles', () => {
  test('is plain CSS the browser can read as it is', () => {
    expect(globalCss).toContain(cssVariables);
    expect(globalCss.match(/.{0,60}(=>|function ?\(|undefined|\[object|&).{0,60}/g)).toBeNull();
    expect(globalCss.split('{')).toHaveLength(globalCss.split('}').length);
  });
});
