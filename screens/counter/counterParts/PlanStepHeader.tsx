import React from 'react';
import { Text, StyleSheet } from 'react-native';
import i18n from '@/utils/translations';
import { Colors } from '@/constants/Colors';
import {
  KNIT_PLAN_PHASE_TITLE_KEYS,
  type KnitPlanPhaseId,
} from '@/utils/knitPlan';

type PlanStepHeaderProps = {
  phaseIndex: number;
  phaseCount: number;
  phaseId: KnitPlanPhaseId;
  /** Increase scheme the plan counts by (shown on the raglan increases step). */
  increaseScheme?: string;
};

export function PlanStepHeader({
  phaseIndex,
  phaseCount,
  phaseId,
  increaseScheme,
}: PlanStepHeaderProps) {
  const titleKey = KNIT_PLAN_PHASE_TITLE_KEYS[phaseId];
  return (
  <>
      <Text style={styles.stepOf}>
        {i18n.t('knitPlanStepOf', {
          step: phaseIndex + 1,
          total: phaseCount,
        })}
      </Text>
      <Text style={[styles.phaseTitle, increaseScheme ? styles.phaseTitleWithScheme : null]}>
        {i18n.t(titleKey)}
      </Text>
      {increaseScheme ? (
        <Text style={styles.scheme}>{`${i18n.t('option')} ${increaseScheme}`}</Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  stepOf: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
    marginTop: 4,
  },
  phaseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 2,
    marginBottom: 8,
    textAlign: 'center',
  },
  phaseTitleWithScheme: {
    marginBottom: 2,
  },
  scheme: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.light.tint,
    marginBottom: 8,
    textAlign: 'center',
  },
});
