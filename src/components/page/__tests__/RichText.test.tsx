import { BLOCKS, type Document } from '@contentful/rich-text-types';

import RichText from '@/components/page/RichText';
import { render, screen } from '@/utils/test-utils';

const heading = (nodeType: string, value: string) => ({
  nodeType,
  data: {},
  content: [{ nodeType: 'text', value, marks: [], data: {} }],
});

test('headings follow the page title in order, whatever level the editor picked', () => {
  const document = {
    nodeType: BLOCKS.DOCUMENT,
    data: {},
    content: [heading(BLOCKS.HEADING_3, 'Ko izdarījām'), heading(BLOCKS.HEADING_4, 'Augi')],
  } as unknown as Document;
  render(<RichText document={document} />);

  expect(screen.getByRole('heading', { level: 2, name: 'Ko izdarījām' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 3, name: 'Augi' })).toBeInTheDocument();
});

test('renders nothing without a document', () => {
  const { container } = render(<RichText />);
  expect(container).toBeEmptyDOMElement();
});
