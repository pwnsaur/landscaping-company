/** @jest-environment node */

import { BLOCKS, MARKS } from '@contentful/rich-text-types';

import { createMockProject } from '@/components/__mocks__/mockProject';
import { translateTexts } from '@/lib/translation/deepl';
import { localizeProject, localizeSiteSettings } from '@/lib/translation/localizeContent';
import { fromXml, toXml, unitKey, unitXml } from '@/lib/translation/units';

// Aliases aren't resolved inside jest.mock (SWC rewrites only imports), so use a relative path.
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
jest.mock('../deepl', () => ({ translateTexts: jest.fn() }));

const mockedTranslate = translateTexts as jest.MockedFunction<typeof translateTexts>;

/** Fake DeepL: upper-cases text but keeps markup, like the real service. */
const shout = async (texts: string[]) =>
  texts.map((text) => text.replace(/(^|>)([^<]+)/g, (_, tag, body) => `${tag}${body.toUpperCase()}`));

const text = (value: string, marks: string[] = []) => ({
  nodeType: 'text',
  value,
  marks: marks.map((type) => ({ type })),
  data: {},
});

describe('toXml / fromXml', () => {
  test('round-trip markup characters and protect the brand', () => {
    const source = 'Brasika & draugi <3';
    expect(toXml(source)).toBe('<keep>Brasika</keep> &amp; draugi &lt;3');
    expect(fromXml(toXml(source))).toBe(source);
  });

  test('stored units keep their run markers but escape the text', () => {
    const xml = '<t0>Ļoti &amp; </t0><t1>skaists</t1>';
    expect(unitKey(xml)).toBe('<t0>Ļoti & </t0><t1>skaists</t1>');
    expect(unitXml('<t0>Very & </t0><t1>nice</t1>')).toBe('<t0>Very &amp; </t0><t1>nice</t1>');
  });
});

describe('localizeProject', () => {
  beforeEach(() => mockedTranslate.mockImplementation(shout));

  test('keeps the Latvian text, with dashes tied to the word before', async () => {
    const project = createMockProject({ title: 'Dārzs — un terase' });
    const latvian = await localizeProject(project, 'lv');
    expect(latvian).toEqual({
      ...project,
      fields: { ...project.fields, title: 'Dārzs\u00a0- un terase' },
    });
    expect(mockedTranslate).not.toHaveBeenCalled();
  });

  test('translates fields and keeps rich-text formatting', async () => {
    const project = createMockProject({ title: 'Dārzs' });
    (project.fields as Record<string, unknown>).content = {
      nodeType: BLOCKS.DOCUMENT,
      data: {},
      content: [
        {
          nodeType: BLOCKS.PARAGRAPH,
          data: {},
          content: [text('Ļoti '), text('skaists', [MARKS.BOLD]), text(' dārzs.')],
        },
      ],
    };

    const english = await localizeProject(project, 'en');
    const paragraph = (english.fields.content as { content: { content: { value: string; marks: unknown[] }[] }[] })
      .content[0]!.content;

    expect(english.fields.title).toBe('DĀRZS');
    expect(paragraph.map((run) => run.value)).toEqual(['ĻOTI ', 'SKAISTS', ' DĀRZS.']);
    expect(paragraph[1]!.marks).toEqual([{ type: MARKS.BOLD }]);
    // The source entry is not modified.
    expect(project.fields.title).toBe('Dārzs');
  });

  test('keeps the text when DeepL drops the run markers', async () => {
    mockedTranslate.mockImplementation(async (texts) => texts.map(() => 'Very beautiful garden.'));
    const project = createMockProject();
    (project.fields as Record<string, unknown>).content = {
      nodeType: BLOCKS.DOCUMENT,
      data: {},
      content: [
        { nodeType: BLOCKS.PARAGRAPH, data: {}, content: [text('Ļoti '), text('skaists', [MARKS.BOLD])] },
      ],
    };

    const english = await localizeProject(project, 'en');
    const runs = (english.fields.content as { content: { content: { value: string }[] }[] }).content[0]!
      .content;
    expect(runs.map((run) => run.value)).toEqual(['Very beautiful garden.', '']);
  });
});

describe('localizeSiteSettings', () => {
  test('translates descriptive lines but not contact details', async () => {
    mockedTranslate.mockImplementation(shout);
    const settings = { phone: '+371 20 000 000', address: 'Dārza iela 1', serviceArea: 'Visa Latvija' };
    expect(await localizeSiteSettings(settings, 'ru')).toEqual({ ...settings, serviceArea: 'VISA LATVIJA' });
  });
});
