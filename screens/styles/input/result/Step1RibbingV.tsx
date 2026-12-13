import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { observer } from 'mobx-react-lite';
import i18n from '@/utils/translations';
import { Image } from 'expo-image';
import { Colors } from '@/constants/Colors';
import { hasStraightNeckband } from '@/constants/samplePresets';
import introState from '@/state/introState';
import ResultStepTitle from './ResultStepTitle';
import Step1CollarExpandable from './Step1CollarExpandable';
import BreakdownRow from './BreakdownRow';
import CollarSequenceStrip, { type CollarSegment } from './CollarSequenceStrip';
import {
  RESULT_COLORS,
  resultCardStyles,
  resultTypography,
} from './resultSharedStyles';

interface Step1RibbingVProps {
  results: any;
  NRrezV: number;
  SpribVcorn: number;
  resultStringV01: string;
  resultStringV11: string;
  resultStringV12: string;
  resultStringV22: string;
  resultStringV23: string;
}

const Step1RibbingV = observer(({
  results,
  NRrezV,
  SpribVcorn,
  resultStringV01,
  resultStringV11,
  resultStringV12,
  resultStringV22,
  resultStringV23,
}: Step1RibbingVProps) => {
  const navigation = useNavigation();

  const navigateToRibbingCopyV = () => {
    (navigation as any).navigate('Raglan', { screen: 'Ribbing' });
  };

  // Round neck: the neckband is knit straight, the front keeps SVfront stitches every row.
  const straightNeckband = hasStraightNeckband(introState.style);
  const startStitches = straightNeckband
    ? results.SOcutV + results.SpribVcorn * 2
    : results.SOcutV;
  const endStitches = results.SOcutV + results.SpribVcorn * 2;

  // V-neck: two front halves with the corner increases between them.
  // Round neck: no corner, so the whole front (SVfront per half) is one section.
  const frontSegments: CollarSegment[] = straightNeckband
    ? [
        { kind: 'stitch', labelKey: 'front', topColor: RESULT_COLORS.front, bottomColor: RESULT_COLORS.lastRowCollar, value: results.SVfront * 2 },
      ]
    : [
        { kind: 'stitch', labelKey: 'front', topColor: RESULT_COLORS.front, bottomColor: RESULT_COLORS.lastRowCollar, value: results.SV },
        { kind: 'increase', labelKey: 'adding', value: results.SpribVcorn },
        { kind: 'increase', labelKey: 'adding', value: results.SpribVcorn },
        { kind: 'stitch', labelKey: 'front', topColor: RESULT_COLORS.front, bottomColor: RESULT_COLORS.lastRowCollar, value: results.SV },
      ];

  const collarSegments: CollarSegment[] = [
    { kind: 'stitch', labelKey: 'raglan', topColor: RESULT_COLORS.raglan, bottomColor: RESULT_COLORS.lastRowCollar, value: results.KV },
    { kind: 'stitch', labelKey: 'sleeve', topColor: RESULT_COLORS.sleeve, bottomColor: RESULT_COLORS.lastRowCollar, value: results.SaV },
    { kind: 'stitch', labelKey: 'raglan', topColor: RESULT_COLORS.raglan, bottomColor: RESULT_COLORS.lastRowCollar, value: results.KV },
    { kind: 'stitch', labelKey: 'back', topColor: RESULT_COLORS.back, bottomColor: RESULT_COLORS.lastRowCollar, value: results.SFrontV },
    { kind: 'stitch', labelKey: 'raglan', topColor: RESULT_COLORS.raglan, bottomColor: RESULT_COLORS.lastRowCollar, value: results.KV },
    { kind: 'stitch', labelKey: 'sleeve', topColor: RESULT_COLORS.sleeve, bottomColor: RESULT_COLORS.lastRowCollar, value: results.SaV },
    { kind: 'stitch', labelKey: 'raglan', topColor: RESULT_COLORS.raglan, bottomColor: RESULT_COLORS.lastRowCollar, value: results.KV },
    ...frontSegments,
  ];

  const spribRatio = Math.floor(SpribVcorn / NRrezV);

  return (
    <View style={styles.container}>
      <ResultStepTitle step={1} titleKey="collarKnitting" />

      <Step1CollarExpandable variant={straightNeckband ? 'round-neck' : 'v-neck'}>
        <View style={resultCardStyles.card}>
          <View style={styles.ribbingHeader}>
            <Text style={[resultTypography.sectionTitle, styles.castOnInstruction]}>
              {i18n.t('step1CastOnInstruction')}
            </Text>
            <View style={styles.yellowIndicator} />
          </View>

          <View style={styles.chartRow}>
            <Text style={resultTypography.label}>{i18n.t('knittingChart')}:</Text>
            <TouchableOpacity style={styles.viewChartButton} onPress={navigateToRibbingCopyV}>
              <Image
                source={require('@/assets/images/view1.png')}
                style={styles.viewIcon}
                contentFit="contain"
              />
            </TouchableOpacity>
          </View>

          <View style={resultCardStyles.divider} />

          <Text style={[resultTypography.body, styles.vNeckHint]}>
            {i18n.t(straightNeckband ? 'step1RoundNeckStraightHint' : 'step1FormVNeckHint')}
          </Text>

          <View style={resultCardStyles.infoRow}>
            <Text style={resultTypography.label}>{i18n.t('stitches')}:</Text>
            {straightNeckband ? (
              <Text style={resultTypography.value}>{startStitches}</Text>
            ) : (
              <View style={styles.stitchRange}>
                <Text style={resultTypography.value}>
                  {i18n.t('start')}: {startStitches}
                </Text>
                <Text style={resultTypography.value}>
                  {i18n.t('end')}: {endStitches}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.stitchBreakdown}>
            <Text style={styles.breakdownTitle}>{i18n.t('step1StitchBreakdown')}</Text>
            <BreakdownRow color={RESULT_COLORS.back} label={i18n.t('back')} value={results.SFrontV} />
            <BreakdownRow
              color={RESULT_COLORS.front}
              label={i18n.t('front')}
              value={results.SVfront * 2}
              detail={straightNeckband ? undefined : `${i18n.t('start')}: ${results.SVO}`}
            />
            <BreakdownRow
              color={RESULT_COLORS.sleeve}
              label={i18n.t('sleeve')}
              value={results.SaV}
              detail={i18n.t('step1PerSleeve')}
            />
            <BreakdownRow
              color={RESULT_COLORS.raglan}
              label={i18n.t('raglan')}
              value={results.KV}
              detail={i18n.t('step1PerRaglanLine')}
            />
            {straightNeckband ? null : (
              <BreakdownRow
                color={RESULT_COLORS.lastRowCollar}
                label={i18n.t('additionsOnEachSideOfVLine')}
                value={results.SpribVcorn}
              />
            )}
          </View>

          <View style={resultCardStyles.infoRow}>
            <Text style={resultTypography.label}>{i18n.t('knitting')}:</Text>
            <Image
              source={require('@/assets/images/knitcircle.svg')}
              style={styles.knitIcon}
              contentFit="contain"
            />
          </View>

          <View style={resultCardStyles.infoRow}>
            <Text style={resultTypography.label}>{i18n.t('rows')}:</Text>
            <Text style={resultTypography.value}>{results.NRrezV}</Text>
          </View>

          <View style={styles.roundOrderSection}>
            <Text style={resultTypography.sectionTitle}>{i18n.t('step1RoundOrder')}</Text>
            <Text style={styles.roundOrderHint}>{i18n.t('step1RoundOrderHint')}</Text>
            <CollarSequenceStrip segments={collarSegments} />
          </View>

          {!straightNeckband && (spribRatio === 0 ||
            (spribRatio === 1 && SpribVcorn > NRrezV) ||
            (spribRatio === 2 && SpribVcorn > 2 * NRrezV) ||
            SpribVcorn === NRrezV ||
            SpribVcorn === 2 * NRrezV) && (
            <View style={styles.sequenceCard}>
              <Text style={resultTypography.sectionTitle}>{i18n.t('sequenceOfAdditions')}</Text>
              {spribRatio === 0 ? (
                <Text style={resultTypography.body}>{resultStringV01}</Text>
              ) : null}
              {SpribVcorn === NRrezV ? (
                <Text style={resultTypography.body}>{resultStringV11}</Text>
              ) : null}
              {spribRatio === 1 && SpribVcorn > NRrezV ? (
                <Text style={resultTypography.body}>{resultStringV12}</Text>
              ) : null}
              {SpribVcorn === 2 * NRrezV ? (
                <Text style={resultTypography.body}>{resultStringV22}</Text>
              ) : null}
              {spribRatio === 2 && SpribVcorn > 2 * NRrezV ? (
                <Text style={resultTypography.body}>{resultStringV23}</Text>
              ) : null}
            </View>
          )}
        </View>
      </Step1CollarExpandable>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: RESULT_COLORS.background,
  },
  ribbingHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    justifyContent: 'space-between',
    gap: 10,
  },
  castOnInstruction: {
    flex: 1,
    fontWeight: '600',
    lineHeight: 20,
  },
  vNeckHint: {
    marginBottom: 12,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  viewChartButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  viewIcon: {
    width: 25,
    height: 25,
    tintColor: '#ffffff',
  },
  stitchRange: {
    alignItems: 'flex-end',
    gap: 4,
  },
  yellowIndicator: {
    width: 17,
    height: 17,
    backgroundColor: RESULT_COLORS.lastRowCollar,
    borderWidth: 1,
    borderColor: '#000',
  },
  stitchBreakdown: {
    marginTop: -4,
    marginBottom: 12,
    paddingTop: 8,
    paddingHorizontal: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    gap: 2,
  },
  breakdownTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: RESULT_COLORS.textSecondary,
    marginBottom: 6,
  },
  roundOrderSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: RESULT_COLORS.divider,
    gap: 4,
  },
  roundOrderHint: {
    fontSize: 12,
    color: RESULT_COLORS.textSecondary,
    lineHeight: 16,
    marginBottom: 4,
  },
  knitIcon: {
    width: 25,
    height: 25,
  },
  sequenceCard: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    gap: 6,
  },
});

export default Step1RibbingV;
