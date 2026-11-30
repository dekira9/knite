import { observer } from 'mobx-react-lite';
import introState from '@/state/introState';
import { usesVNeckLayout } from '@/constants/samplePresets';
import SleeveRegular from './sleeveO';
import SleeveVNeck from './sleeveV';

export default observer(function SleeveScreen() {
  return usesVNeckLayout(introState.style) ? <SleeveVNeck /> : <SleeveRegular />;
});
