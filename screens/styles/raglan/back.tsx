import { observer } from 'mobx-react-lite';
import introState from '@/state/introState';
import { usesVNeckLayout } from '@/constants/samplePresets';
import BackRegular from './backO';
import BackVNeck from './backV';

export default observer(function BackScreen() {
  return usesVNeckLayout(introState.style) ? <BackVNeck /> : <BackRegular />;
});
