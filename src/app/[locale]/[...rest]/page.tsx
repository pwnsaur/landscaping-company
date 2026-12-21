import { notFound } from 'next/navigation';

/** Unknown paths inside a locale render the translated 404 inside the normal layout. */
const CatchAll = () => notFound();

export default CatchAll;
