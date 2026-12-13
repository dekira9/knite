import { observer } from 'mobx-react-lite';
import introState from '@/state/introState';
import { usesVNeckLayout } from '@/constants/samplePresets';
import FrontRegular from './frontO';
import FrontVNeck from './frontV';

export default observer(function FrontScreen() {
  return usesVNeckLayout(introState.style) ? <FrontVNeck /> : <FrontRegular />;
});
