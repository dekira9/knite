import { observer } from 'mobx-react-lite';
import introState from '@/state/introState';
import { usesVNeckLayout } from '@/constants/samplePresets';
import RibbingRegular from './ribbingO';
import RibbingVNeck from './ribbingV';

export default observer(function RibbingScreen() {
  return usesVNeckLayout(introState.style) ? <RibbingVNeck /> : <RibbingRegular />;
});
