import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  useNavigation,
  useRoute,
  RouteProp,
  NavigationProp,
  ParamListBase,
} from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { observer } from 'mobx-react-lite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import i18n from '@/utils/translations';
import rowCounterState from '@/state/rowCounterState';
import { counterDisplayName } from '@/state/knitPlanProjectSync';
import { Colors } from '@/constants/Colors';
import { buildStepsPlan } from '@/utils/stepsPlan';
import { buildStepsChartModel } from '@/utils/stepsChart';
import {
  CHART_HIGHLIGHT_FILL,
  CHART_PALETTE,
} from '@/screens/styles/raglan/chartModels/palette';
import { raglanChartPageStyles } from '@/screens/styles/raglan/raglanChartPageStyles';
import {
  StepsSvgChart,
  STEPS_DECREASE_FILL,
  STEPS_INCREASE_SYMBOL,
} from './counterParts/StepsSvgChart';

type StepsChartRouteParams = {
  StepsCounterChart: { counterId: string };
};

type LegendItem = { color: string; symbol: string; labelKey: string };

/**
 * Route `StepsCounterChart`: stitch chart of a steps counter (pattern stages or a
 * sleeve with decreases), the row about to be knitted highlighted.
 */
export default observer(function StepsCounterChartScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<StepsChartRouteParams, 'StepsCounterChart'>>();
  const insets = useSafeAreaInsets();
  const counter = rowCounterState.getCounter(route.params.counterId);

  const plan = useMemo(() => {
    if (counter?.stepsSource == null) {
      return null;
    }
    const result = buildStepsPlan(counter.stepsSource);
    return result.ok ? result.plan : null;
  }, [counter?.stepsSource]);
  const model = useMemo(() => (plan ? buildStepsChartModel(plan) : null), [plan]);

  if (!counter || !plan || !model) {
    return null;
  }

  const highlightedRow = Math.min(counter.count + 1, plan.rows);
  const hasIncreases = plan.changes.some((c) => c > 0);
  const hasDecreases = plan.changes.some((c) => c < 0);
  const legend: LegendItem[] = [
    { color: CHART_PALETTE.ribbing, symbol: '', labelKey: 'stepsCounterStartStitchesShort' },
    { color: CHART_PALETTE.knit, symbol: '', labelKey: 'knitting' },
    ...(hasIncreases
      ? [{ color: CHART_PALETTE.increase, symbol: STEPS_INCREASE_SYMBOL, labelKey: 'stepsStageIncrease' }]
      : []),
    ...(hasDecreases
      ? [{ color: STEPS_DECREASE_FILL, symbol: '/', labelKey: 'stepsStageDecrease' }]
      : []),
    { color: CHART_HIGHLIGHT_FILL, symbol: '', labelKey: 'currentRow' },
  ];

  return (
    <View style={[raglanChartPageStyles.page, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          accessibilityLabel={i18n.t('goBack')}
        >
          <Ionicons name="chevron-back" size={28} color={Colors.light.tint} />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {counterDisplayName(counter)}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <Text style={raglanChartPageStyles.metaText}>
        {i18n.t('knitPlanRowOf', { row: highlightedRow, total: plan.rows })}
        {plan.startStitches != null && plan.endStitches != null
          ? ` · ${i18n.t('stepsCounterStitchesFromTo', {
              from: plan.startStitches,
              to: plan.endStitches,
            })}`
          : ''}
      </Text>

      <View style={styles.legend}>
        {legend.map((item) => (
          <View key={item.labelKey} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: item.color }]}>
              {item.symbol ? <Text style={styles.swatchSymbol}>{item.symbol}</Text> : null}
            </View>
            <Text style={styles.legendLabel}>{i18n.t(item.labelKey)}</Text>
          </View>
        ))}
      </View>

      <View style={[raglanChartPageStyles.chartArea, { paddingBottom: insets.bottom }]}>
        <StepsSvgChart model={model} highlightedRow={highlightedRow} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  backButton: { padding: 4, marginRight: 4 },
  headerSpacer: { width: 36 },
  title: { flex: 1, fontSize: 18, fontWeight: '600', textAlign: 'center' },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  swatch: {
    width: 12,
    height: 12,
    borderWidth: 1,
    borderColor: '#000',
    marginRight: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchSymbol: { fontSize: 8, fontWeight: '700', color: '#003366' },
  legendLabel: { fontSize: 11, color: '#4B5563' },
});
