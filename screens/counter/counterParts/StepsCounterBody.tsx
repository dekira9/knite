import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import i18n from '@/utils/translations';
import { Colors } from '@/constants/Colors';
import type { StepsPlan, StepsRowInfo, StepsStage } from '@/utils/stepsPlan';
import { counterScreenStyles as styles } from './counterScreenStyles';

type StepsCounterBodyProps = {
  count: number;
  plan: StepsPlan;
  stageCount: number;
  rowInfo: StepsRowInfo;
  tapHeight: number;
  onIncrement: () => void;
  onEdit: () => void;
  /** i18n key of the edit link ("Edit stages" or "Edit sleeve sizes"). */
  editLabelKey: string;
  /** Opens the stitch chart; absent when the plan has no starting stitch count. */
  onOpenChart?: () => void;
};

export function stageSummary(stage: StepsStage): string {
  if (stage.kind === 'plain') {
    return i18n.t('stepsStageSummaryPlain', { rows: stage.every });
  }
  return i18n.t(
    stage.kind === 'increase' ? 'stepsStageSummaryIncrease' : 'stepsStageSummaryDecrease',
    { stitches: stage.stitches, every: stage.every, times: stage.times },
  );
}

/** Counter that follows pattern stages: what to do on the row about to be knitted. */
export function StepsCounterBody({
  count,
  plan,
  stageCount,
  rowInfo,
  tapHeight,
  onIncrement,
  onEdit,
  editLabelKey,
  onOpenChart,
}: StepsCounterBodyProps) {
  const done = count >= plan.rows;
  const progress = Math.min(count / plan.rows, 1);

  let rowKind = i18n.t('stepsRowPlain');
  if (rowInfo.change > 0) {
    rowKind = i18n.t('stepsRowIncrease', { count: rowInfo.change });
  } else if (rowInfo.change < 0) {
    rowKind = i18n.t('stepsRowDecrease', { count: -rowInfo.change });
  }

  return (
    <>
      <View style={styles.countSection}>
        <Text style={styles.rowLabel}>{i18n.t('rowCounterRow')}</Text>
        <Text style={styles.bigCount}>{count}</Text>
        <Text style={styles.ofTarget}>
          {i18n.t('knitPlanRowOf', { row: Math.min(count + 1, plan.rows), total: plan.rows })}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      </View>

      {done ? (
        <View style={local.card}>
          <Text style={[local.rowKind, local.highlight]}>
            {plan.endStitches != null
              ? i18n.t('stepsRowDoneStitches', { count: plan.endStitches })
              : i18n.t('stepsRowDone')}
          </Text>
        </View>
      ) : (
        <View style={local.card}>
          <Text style={local.stage}>
            {i18n.t('stepsRowStage', { n: rowInfo.stageIndex + 1, total: stageCount })}
            {': '}
            {stageSummary(rowInfo.stage)}
          </Text>
          <Text style={local.detail}>
            {i18n.t('stepsRowStageRow', {
              row: rowInfo.stageRow,
              total: rowInfo.stageRows,
            })}
          </Text>
          <Text
            style={[local.rowKind, rowInfo.isChangeRow ? local.highlight : local.plain]}
          >
            {rowKind}
          </Text>
          {rowInfo.isChangeRow ? (
            <Text style={local.detail}>
              {i18n.t('stepsRowRepeat', {
                done: rowInfo.repeatDone,
                total: rowInfo.repeatTotal,
              })}
            </Text>
          ) : rowInfo.rowsToNextChange != null ? (
            <Text style={local.detail}>
              {i18n.t('stepsRowNextChangeIn', { count: rowInfo.rowsToNextChange })}
            </Text>
          ) : null}
          {rowInfo.stitchesAfter != null ? (
            <Text style={local.detail}>
              {i18n.t('knitPlanStitchesAfter', { count: rowInfo.stitchesAfter })}
            </Text>
          ) : null}
        </View>
      )}

      {!done ? (
        <TouchableOpacity
          style={[styles.tapArea, { minHeight: tapHeight }]}
          onPress={onIncrement}
          activeOpacity={0.85}
        >
          <Text style={styles.tapPlus}>+</Text>
          <Text style={styles.tapHint}>{i18n.t('rowCounterTapHint')}</Text>
        </TouchableOpacity>
      ) : null}

      <View style={local.links}>
        {onOpenChart ? (
          <TouchableOpacity style={styles.prevPhaseLink} onPress={onOpenChart}>
            <Text style={styles.prevPhaseText}>{i18n.t('shapeChartOpen')}</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.prevPhaseLink} onPress={onEdit}>
          <Text style={styles.prevPhaseText}>{i18n.t(editLabelKey)}</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

const local = StyleSheet.create({
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    columnGap: 24,
  },
  card: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 16,
    marginBottom: 16,
  },
  stage: {
    fontSize: 15,
    fontWeight: '600',
    color: '#444',
  },
  rowKind: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4,
  },
  highlight: {
    color: Colors.light.tint,
  },
  plain: {
    color: '#11181C',
  },
  detail: {
    fontSize: 15,
    color: '#444',
    marginTop: 4,
  },
});
