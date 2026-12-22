import { hasContactDetails, phoneHref, socialLinks, toSiteSettings } from '@/lib/siteSettings';
import { businessSchema } from '@/lib/structuredData';
import type { TypeSiteSettings } from '@/types/contentfulTypes';

const entry = (fields: Record<string, unknown>) =>
  ({ sys: { id: 'settings' }, fields: { title: 'Vietnes iestatījumi', ...fields } }) as unknown as TypeSiteSettings;

describe('toSiteSettings', () => {
  test('trims values and drops empty ones', () => {
    expect(toSiteSettings(entry({ phone: ' +371 20 000 000 ', email: '  ' }))).toEqual({
      phone: '+371 20 000 000',
      email: undefined,
      address: undefined,
      serviceArea: undefined,
      hours: undefined,
      facebook: undefined,
      instagram: undefined,
    });
  });

  test('is empty without an entry', () => {
    expect(hasContactDetails(toSiteSettings(null))).toBe(false);
  });
});

test('phoneHref keeps digits and the leading plus', () => {
  expect(phoneHref('+371 20 000 000')).toBe('tel:+37120000000');
});

test('socialLinks lists only filled profiles', () => {
  expect(socialLinks({ instagram: 'https://instagram.com/brasika' })).toEqual([
    { label: 'Instagram', href: 'https://instagram.com/brasika' },
  ]);
});

describe('businessSchema', () => {
  const copy = { description: 'Ainavu darbi', country: 'Latvija', serviceType: 'Ainavu darbi' };

  test('adds contact fields only when they exist', () => {
    const empty = businessSchema('lv', copy);
    expect(empty).not.toHaveProperty('telephone');
    expect(empty.areaServed).toEqual({ '@type': 'Country', name: 'Latvija' });

    const filled = businessSchema('lv', copy, {
      phone: '+371 20 000 000',
      serviceArea: 'Rīga un Pierīga',
    });
    expect(filled).toMatchObject({
      telephone: '+371 20 000 000',
      areaServed: { '@type': 'Place', name: 'Rīga un Pierīga' },
    });
  });

  test('uses the localized home page and copy', () => {
    const english = businessSchema('en', { ...copy, description: 'Landscaping', country: 'Latvia' });
    expect(english).toMatchObject({ description: 'Landscaping', url: expect.stringMatching(/\/en$/) });
    expect(english.areaServed).toEqual({ '@type': 'Country', name: 'Latvia' });
  });
});
