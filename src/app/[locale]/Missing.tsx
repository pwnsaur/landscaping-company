import Status404 from '@/components/page/Status404';

import NotFound from './not-found';

/**
 * What a page returns when what it is about doesn't exist. Not in `not-found.tsx` itself: Next sends
 * that one along with every page, and the script of `Status404` with it.
 */
const Missing = () => (
  <>
    <Status404 />
    <NotFound />
  </>
);

export default Missing;
