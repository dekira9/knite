import React from 'react';
import i18n from '@/utils/translations';
import ResultStepExpandable from './ResultStepExpandable';
import { ROUND_NECK_PREVIEW_BACKGROUND } from './resultSharedStyles';

type Props = {
  variant: 'regular' | 'v-neck' | 'round-neck';
  children: React.ReactNode;
};

const COLLAR_IMAGES = {
  regular: require('@/assets/images/collarO.png'),
  'v-neck': require('@/assets/images/collarV.png'),
  'round-neck': require('@/assets/images/collarOV.png'),
} as const;

const COLLAR_ASPECT_RATIOS = {
  regular: 1010 / 768,
  'v-neck': 855 / 992,
  'round-neck': 1009 / 999,
} as const;

const COLLAR_BACKGROUNDS: Partial<Record<Props['variant'], string>> = {
  'round-neck': ROUND_NECK_PREVIEW_BACKGROUND,
};

/** Step 1 collar preview → calculation. */
export default function Step1CollarExpandable({ variant, children }: Props) {
  return (
    <ResultStepExpandable
      previewSource={COLLAR_IMAGES[variant]}
      accessibilityLabel={i18n.t('collarKnitting')}
      imageAspectRatio={COLLAR_ASPECT_RATIOS[variant]}
      previewBackgroundColor={COLLAR_BACKGROUNDS[variant]}
    >
      {children}
    </ResultStepExpandable>
  );
}
