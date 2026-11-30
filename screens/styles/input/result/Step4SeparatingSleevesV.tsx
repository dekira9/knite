import React from 'react';
import { View } from 'react-native';
import { observer } from 'mobx-react-lite';
import i18n from '@/utils/translations';
import ResultStepTitle from './ResultStepTitle';
import ResultStepExpandable from './ResultStepExpandable';
import { ROUND_NECK_PREVIEW_BACKGROUND } from './resultSharedStyles';
import { step4SeparatingSleevesStylesVNeck } from './Step4SeparatingSleevesParts/stylesVNeck';
import { SeparatingSleevesVNeckCard } from './Step4SeparatingSleevesParts/SeparatingSleevesVNeckCard';
import introState from '@/state/introState';
import { hasStraightNeckband } from '@/constants/samplePresets';

interface Step4SeparatingSleevesVProps {
  results: any;
  handleScrollToTop1: () => void;
}

const styles = step4SeparatingSleevesStylesVNeck;

const Step4SeparatingSleevesV = observer(({
  results,
  handleScrollToTop1,
}: Step4SeparatingSleevesVProps) => {
  const roundNeck = hasStraightNeckband(introState.style);
  const sleeveStitches = results.SaV + 2 * results.SfxV + 2 * results.SKaV;

  return (
    <View style={styles.container}>
      <ResultStepTitle step={4} titleKey="separatingBodyAndSleeves" />

      <ResultStepExpandable
        previewSource={
          roundNeck
            ? require('@/assets/images/collarOVaz.png')
            : require('@/assets/images/v-neck.png')
        }
        accessibilityLabel={i18n.t('separatingBodyAndSleeves')}
        previewBackgroundColor={roundNeck ? ROUND_NECK_PREVIEW_BACKGROUND : undefined}
        imageAspectRatio={roundNeck ? 2144 / 1123 : 2979 / 1408}
      >
        <SeparatingSleevesVNeckCard
          styles={styles}
          sRostok={results.SRostok}
          sleeveStitches={sleeveStitches}
          sPodr={results.SPodr}
          handleScrollToTop1={handleScrollToTop1}
        />
      </ResultStepExpandable>
    </View>
  );
});

export default Step4SeparatingSleevesV;
