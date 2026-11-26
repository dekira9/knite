import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import i18n from '@/utils/translations';
import { Colors } from '@/constants/Colors';
import type { ShapePlan, ShapeRowInfo } from '@/utils/shapePlan';
import { counterScreenStyles as styles } from './counterScreenStyles';

type ShapeCounterBodyProps = {
  count: number;
  plan: ShapePlan;
  rowInfo: ShapeRowInfo;
  tapHeight: number;
  onIncrement: () => void;
  onEdit: () => void;
  onOpenChart: () => void;
};

/** Counter for a raglan knitted by the trapezoid drawing: what to add on the row about to be knitted. */
export function ShapeCounterBody({
  count,
  plan,
  rowInfo,
  tapHeight,
  onIncrement,
  onEdit,
  onOpenChart,
}: ShapeCounterBodyProps) {
  const done = count >= plan.rows;
  const progress = Math.min(count / plan.rows, 1);

  return (
    <>
      <View style={styles.countSection}>
        <Text style={styles.rowLabel}>{i18n.t('rowCounterRow')}</Text>
        <Text style={styles.bigCount}>{count}</Text>
        <Text style={styles.ofTarget}>
          {i18n.t('knitPlanRowOf', { row: rowInfo.row, total: plan.rows })}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      </View>

      {done ? (
        <View style={local.card}>
          <Text style={[local.rowKind, local.increase]}>
            {i18n.t('shapeRowDone', { count: plan.endStitches })}
          </Text>
        </View>
      ) : (
        <View style={local.card}>
          <Text
            style={[local.rowKind, rowInfo.isIncreaseRow ? local.increase : local.plain]}
          >
            {rowInfo.isIncreaseRow
              ? i18n.t('shapeRowIncrease')
              : i18n.t('knitPlanPlainRow')}
          </Text>
          {rowInfo.backPerSide > 0 ? (
            <Text style={local.detail}>
              {i18n.t('shapeRowBack', { count: rowInfo.backPerSide })}
            </Text>
          ) : null}
          {rowInfo.sleevePerSide > 0 ? (
            <Text style={local.detail}>
              {i18n.t('shapeRowSleeve', { count: rowInfo.sleevePerSide })}
            </Text>
          ) : null}
          {!rowInfo.isIncreaseRow && rowInfo.rowsToNextIncrease != null ? (
            <Text style={local.detail}>
              {i18n.t('knitPlanNextIncreaseIn', { count: rowInfo.rowsToNextIncrease })}
            </Text>
          ) : null}
          <Text style={local.detail}>
            {i18n.t('knitPlanStitchesAfter', { count: rowInfo.totalStitchesAfter })}
          </Text>
          <Text style={local.parts}>
            {i18n.t('shapeRowParts', {
              back: rowInfo.backAfter,
              sleeve: rowInfo.sleeveAfter,
            })}
          </Text>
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
        <TouchableOpacity style={styles.prevPhaseLink} onPress={onOpenChart}>
          <Text style={styles.prevPhaseText}>{i18n.t('shapeChartOpen')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.prevPhaseLink} onPress={onEdit}>
          <Text style={styles.prevPhaseText}>{i18n.t('shapeCounterEdit')}</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

const local = StyleSheet.create({
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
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
  rowKind: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  increase: {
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
  parts: {
    fontSize: 14,
    color: '#555',
    marginTop: 10,
  },
});
