import { media } from '@/design-system';
import useMediaQuery from '@/utils/hooks/useMediaQuery';

const MOBILE_QUERY = media.query.down('lg');

const useIsMobile = (): boolean => useMediaQuery(MOBILE_QUERY);

export default useIsMobile;
