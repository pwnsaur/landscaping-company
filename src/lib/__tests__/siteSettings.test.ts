import { phoneHref, toSiteSettings } from '@/lib/siteSettings';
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
    });
  });

  test('is empty without an entry', () => {
    expect(Object.values(toSiteSettings(null)).some(Boolean)).toBe(false);
  });
});

test('phoneHref keeps digits and the leading plus', () => {
  expect(phoneHref('+371 20 000 000')).toBe('tel:+37120000000');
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

  test.each([
    ['Cēsu iela 10, Sigulda, LV-2150', { streetAddress: 'Cēsu iela 10', addressLocality: 'Sigulda', postalCode: 'LV-2150' }],
    ['"Liepas", Siguldas pagasts, Siguldas novads', { streetAddress: '"Liepas"', addressLocality: 'Siguldas pagasts, Siguldas novads' }],
    ['Sigulda', { streetAddress: 'Sigulda' }],
  ])('takes the address apart: %s', (address, parts) => {
    expect(businessSchema('lv', copy, { address }).address).toEqual({
      '@type': 'PostalAddress',
      addressCountry: 'LV',
      ...parts,
    });
  });

  test.each([
    ['P.–Pk. 8:00–17:00', 'Mo-Fr 08:00-17:00'],
    ['P-S 10:00-18:30', 'Mo-Sa 10:00-18:30'],
    ['Pēc vienošanās', undefined],
    ['', undefined],
  ])('tells the hours only when it understands them: %s', (hours, told) => {
    expect(businessSchema('en', copy, {}, hours).openingHours).toBe(told);
  });

  test('uses the localized home page and copy', () => {
    const english = businessSchema('en', { ...copy, description: 'Landscaping', country: 'Latvia' });
    expect(english).toMatchObject({ description: 'Landscaping', url: expect.stringMatching(/\/en$/) });
    expect(english.areaServed).toEqual({ '@type': 'Country', name: 'Latvia' });
  });
});
