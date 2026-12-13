import React, { useMemo, useState } from 'react';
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
import { buildShapePlan } from '@/utils/shapePlan';
import { buildFlatChartModelFromCounts } from '@/screens/styles/raglan/chartModels';
import { RaglanSvgChart } from '@/screens/styles/raglan/RaglanSvgChart';
import { RaglanChartLegend } from '@/screens/styles/raglan/RaglanChartLegend';
import { raglanChartPageStyles } from '@/screens/styles/raglan/raglanChartPageStyles';

type ShapeChartRouteParams = {
  ShapeCounterChart: { counterId: string };
};

type Piece = 'back' | 'sleeve';

/**
 * Route `ShapeCounterChart`: stitch chart of the back/front or sleeve of a drawing
 * counter, drawn like the raglan chart screens, with the counter's row highlighted.
 */
export default observer(function ShapeCounterChartScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<ShapeChartRouteParams, 'ShapeCounterChart'>>();
  const insets = useSafeAreaInsets();
  const counter = rowCounterState.getCounter(route.params.counterId);
  const [piece, setPiece] = useState<Piece>('back');

  const plan = useMemo(() => {
    if (counter?.shapeSource == null) {
      return null;
    }
    const result = buildShapePlan(counter.shapeSource);
    return result.ok ? result.plan : null;
  }, [counter?.shapeSource]);

  const model = useMemo(() => {
    if (!plan) {
      return null;
    }
    return piece === 'back'
      ? buildFlatChartModelFromCounts(plan.backTopStitches, plan.backIncreases, 0)
      : buildFlatChartModelFromCounts(plan.sleeveTopStitches, plan.sleeveIncreases, 0);
  }, [plan, piece]);

  if (!counter || !plan || !model) {
    return null;
  }

  // The row about to be knitted, 0-based like the chart screens.
  const highlightedRow = Math.min(counter.count, plan.rows - 1);
  const from = piece === 'back' ? plan.backTopStitches : plan.sleeveTopStitches;
  const to = piece === 'back' ? plan.backBottomStitches : plan.sleeveBottomStitches;

  const tab = (id: Piece, labelKey: string) => (
    <TouchableOpacity
      key={id}
      style={[styles.tab, piece === id && styles.tabActive]}
      onPress={() => setPiece(id)}
    >
      <Text style={[styles.tabText, piece === id && styles.tabTextActive]}>
        {i18n.t(labelKey)}
      </Text>
    </TouchableOpacity>
  );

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

      <View style={styles.tabs}>
        {tab('back', 'shapeCounterBackSection')}
        {tab('sleeve', 'shapeCounterSleeveSection')}
      </View>

      <Text style={raglanChartPageStyles.metaText}>
        {i18n.t('knitPlanRowOf', { row: highlightedRow + 1, total: plan.rows })}
        {' · '}
        {i18n.t('shapeChartMeta', { from, to })}
      </Text>

      <View style={raglanChartPageStyles.legendStrip}>
        <RaglanChartLegend variant="regular" layout="compact" />
      </View>

      <View style={[raglanChartPageStyles.chartArea, { paddingBottom: insets.bottom }]}>
        <RaglanSvgChart model={model} highlightedRow={highlightedRow} />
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
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.light.tint,
    overflow: 'hidden',
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center' },
  tabActive: { backgroundColor: Colors.light.tint },
  tabText: { fontSize: 15, fontWeight: '600', color: Colors.light.tint },
  tabTextActive: { color: '#fff' },
});
