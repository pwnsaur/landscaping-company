import { createMockAsset } from '@/components/__mocks__/mockAsset';
import { getAssetDescription } from '@/utils/contentfulAsset';

const described = (description: unknown) => {
  const asset = createMockAsset();
  return { ...asset, fields: { ...asset.fields, description } } as typeof asset;
};

test('a photo is told in its own words, or not at all', () => {
  expect(getAssetDescription(described(' Dīķis ar ūdensrozēm '))).toBe('Dīķis ar ūdensrozēm');
  expect(getAssetDescription(described('  '))).toBeUndefined();
  expect(getAssetDescription(described(undefined))).toBeUndefined();
  expect(getAssetDescription(undefined)).toBeUndefined();
});
