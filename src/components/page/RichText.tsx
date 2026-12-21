import { documentToReactComponents, type Options } from '@contentful/rich-text-react-renderer';
import { BLOCKS, type Document } from '@contentful/rich-text-types';

/**
 * Editors pick heading levels by looks; the page needs them in order. The page title is the
 * h1, so the levels an editor uses first (1–3) become h2 and the rest h3.
 */
const section: NonNullable<Options['renderNode']>[string] = (_, children) => <h2>{children}</h2>;
const subsection: NonNullable<Options['renderNode']>[string] = (_, children) => <h3>{children}</h3>;

const options: Options = {
  renderNode: {
    [BLOCKS.HEADING_1]: section,
    [BLOCKS.HEADING_2]: section,
    [BLOCKS.HEADING_3]: section,
    [BLOCKS.HEADING_4]: subsection,
    [BLOCKS.HEADING_5]: subsection,
    [BLOCKS.HEADING_6]: subsection,
  },
};

/** Rich text from Contentful (project and service descriptions). */
const RichText = ({ document }: { document?: Document }) =>
  document ? <>{documentToReactComponents(document, options)}</> : null;

export default RichText;
