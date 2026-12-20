import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  useNavigation,
  useRoute,
  RouteProp,
  NavigationProp,
  ParamListBase,
  StackActions,
} from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { observer } from 'mobx-react-lite';
import { Ionicons } from '@expo/vector-icons';
import i18n from '@/utils/translations';
import rowCounterState from '@/state/rowCounterState';
import { renameCounter } from '@/state/knitPlanProjectSync';
import onboardingState from '@/state/onboardingState';
import { Colors } from '@/constants/Colors';
import { track } from '@/utils/analytics';
import {
  buildShapePlan,
  convertShapeDraft,
  parseShapeNumber,
  type ShapePlanError,
  type ShapePlanSource,
} from '@/utils/shapePlan';
import { ShapeDiagram } from './counterParts/ShapeDiagram';

type ShapeInputRouteParams = {
  ShapeCounterInput: { counterId?: string } | undefined;
};

type FieldId =
  | 'stitchDensity'
  | 'rowDensity'
  | 'backTop'
  | 'backBottom'
  | 'raglanLength'
  | 'sleeveTop'
  | 'sleeveBottom'
  | 'raglanStitches';

type Drafts = Record<FieldId, string>;

const ERROR_KEYS: Record<ShapePlanError, string> = {
  densityInvalid: 'shapeCounterErrorDensityInvalid',
  sizeInvalid: 'shapeCounterErrorSizeInvalid',
  backNarrowing: 'shapeCounterErrorBackNarrowing',
  sleeveNarrowing: 'shapeCounterErrorSleeveNarrowing',
  raglanTooShort: 'shapeCounterErrorRaglanTooShort',
  noRows: 'shapeCounterErrorNoRows',
};

function draftsFrom(source: ShapePlanSource | null | undefined): Drafts {
  const s = (v: number | undefined) => (v != null ? String(v) : '');
  return {
    stitchDensity: s(source?.stitchDensity),
    rowDensity: s(source?.rowDensity),
    backTop: s(source?.backTop),
    backBottom: s(source?.backBottom),
    raglanLength: s(source?.raglanLength),
    sleeveTop: s(source?.sleeveTop),
    sleeveBottom: s(source?.sleeveBottom),
    raglanStitches: source ? String(source.raglanStitches) : '2',
  };
}

const LENGTH_FIELDS: FieldId[] = ['backTop', 'backBottom', 'raglanLength', 'sleeveTop', 'sleeveBottom'];
const DENSITY_FIELDS: FieldId[] = ['stitchDensity', 'rowDensity'];

/** Typed values re-expressed after the app's measurement system was switched. */
function convertDrafts(
  drafts: Drafts,
  from: ShapePlanSource['measurementSystem'],
  to: ShapePlanSource['measurementSystem'],
): Drafts {
  const next = { ...drafts };
  for (const id of LENGTH_FIELDS) {
    next[id] = convertShapeDraft(drafts[id], 'length', from, to);
  }
  for (const id of DENSITY_FIELDS) {
    next[id] = convertShapeDraft(drafts[id], 'density', from, to);
  }
  return next;
}

/**
 * Route `ShapeCounterInput`: gauge and trapezoid sizes of the back/front and sleeve,
 * creating a `shape` row counter (or editing one, with `counterId`). A new counter
 * follows the app's measurement system live; an edited one keeps its own.
 */
function ShapeCounterInputScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<ShapeInputRouteParams, 'ShapeCounterInput'>>();
  const counterId = route.params?.counterId;
  const editing = counterId ? rowCounterState.getCounter(counterId) : undefined;
  const insets = useSafeAreaInsets();

  const measurementSystem: ShapePlanSource['measurementSystem'] =
    editing?.shapeSource?.measurementSystem ??
    (onboardingState.measurementSystem === 'imperial' ? 'imperial' : 'metric');
  const isMetric = measurementSystem === 'metric';
  const unit = i18n.t(isMetric ? 'shapeUnitCm' : 'shapeUnitIn');

  const [drafts, setDrafts] = useState<Drafts>(() => draftsFrom(editing?.shapeSource));
  const [draftsSystem, setDraftsSystem] = useState(measurementSystem);
  if (draftsSystem !== measurementSystem) {
    setDraftsSystem(measurementSystem);
    setDrafts((prev) => convertDrafts(prev, draftsSystem, measurementSystem));
  }
  const [defaultName] = useState(() =>
    i18n.t('shapeCounterDefaultName', { n: rowCounterState.counters.length + 1 }),
  );
  const [nameDraft, setNameDraft] = useState(() => editing?.name ?? '');
  const setField = (id: FieldId) => (text: string) =>
    setDrafts((prev) => ({ ...prev, [id]: text }));

  const source: ShapePlanSource = useMemo(
    () => ({
      version: 1,
      measurementSystem,
      stitchDensity: parseShapeNumber(drafts.stitchDensity),
      rowDensity: parseShapeNumber(drafts.rowDensity),
      backTop: parseShapeNumber(drafts.backTop),
      backBottom: parseShapeNumber(drafts.backBottom),
      raglanLength: parseShapeNumber(drafts.raglanLength),
      sleeveTop: parseShapeNumber(drafts.sleeveTop),
      sleeveBottom: parseShapeNumber(drafts.sleeveBottom),
      raglanStitches: parseShapeNumber(drafts.raglanStitches),
    }),
    [drafts, measurementSystem],
  );
  const result = useMemo(() => buildShapePlan(source), [source]);
  const anyEmpty = Object.values(drafts).some((v) => v.trim() === '');

  const handleSubmit = () => {
    if (!result.ok) {
      return;
    }
    const name = nameDraft.trim() || (editing?.name ?? defaultName);
    if (counterId) {
      rowCounterState.setShapeSource(counterId, source);
      if (name !== editing?.name) {
        renameCounter(counterId, name);
      }
      navigation.goBack();
      return;
    }
    const id = rowCounterState.startShapeCounter(name, source);
    if (id) {
      track('counter_created', { source: 'shape_drawing' });
      navigation.dispatch(StackActions.replace('Counter', { counterId: id }));
    }
  };

  const field = (id: FieldId, label: string, decimal = true) => (
    <View key={id}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={drafts[id]}
        onChangeText={setField(id)}
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        returnKeyType="done"
        placeholder="—"
        placeholderTextColor="#9CA3AF"
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.container, { paddingTop: insets.top }]}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <StatusBar style="dark" />
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessibilityLabel={i18n.t('goBack')}
          >
            <Ionicons name="chevron-back" size={28} color={Colors.light.tint} />
          </TouchableOpacity>
          <Text style={styles.title}>{i18n.t('shapeCounterTitle')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <Text style={styles.label}>{i18n.t('shapeCounterName')}</Text>
        <TextInput
          style={styles.input}
          value={nameDraft}
          onChangeText={setNameDraft}
          placeholder={editing?.name ?? defaultName}
          placeholderTextColor="#9CA3AF"
          returnKeyType="done"
          maxLength={60}
        />

        <Text style={styles.intro}>{i18n.t('shapeCounterIntro')}</Text>
        <ShapeDiagram />

        <Text style={styles.section}>{i18n.t('shapeCounterGauge')}</Text>
        {field('stitchDensity', i18n.t(isMetric ? 'stitchDensityCM' : 'stitchDensityIN'))}
        {field('rowDensity', i18n.t(isMetric ? 'rowDensityCM' : 'rowDensityIN'))}

        <Text style={styles.section}>{i18n.t('shapeCounterBackSection')}</Text>
        {field('backTop', i18n.t('shapeCounterBackTop', { unit }))}
        {field('backBottom', i18n.t('shapeCounterBackBottom', { unit }))}
        {field('raglanLength', i18n.t('shapeCounterRaglanLength', { unit }))}

        <Text style={styles.section}>{i18n.t('shapeCounterSleeveSection')}</Text>
        {field('sleeveTop', i18n.t('shapeCounterSleeveTop', { unit }))}
        {field('sleeveBottom', i18n.t('shapeCounterSleeveBottom', { unit }))}
        <Text style={styles.hint}>{i18n.t('shapeCounterSleeveRowsHint')}</Text>

        <Text style={styles.section}>{i18n.t('shapeCounterRaglanSection')}</Text>
        {field('raglanStitches', i18n.t('shapeCounterRaglanStitches'), false)}

        {result.ok ? (
          <View style={styles.summary}>
            <Text style={styles.summaryLine}>
              {i18n.t('shapeCounterHeight', {
                height: result.plan.height.toFixed(1),
                unit,
              })}
            </Text>
            <Text style={[styles.summaryLine, styles.summaryStrong]}>
              {i18n.t('shapeCounterRows', { rows: result.plan.rows })}
            </Text>
            <Text style={styles.summaryLine}>
              {i18n.t('shapeCounterBackSummary', {
                from: result.plan.backTopStitches,
                to: result.plan.backBottomStitches,
                perSide: result.plan.backIncreasesPerSide,
              })}
            </Text>
            <Text style={styles.summaryLine}>
              {i18n.t('shapeCounterSleeveSummary', {
                from: result.plan.sleeveTopStitches,
                to: result.plan.sleeveBottomStitches,
                perSide: result.plan.sleeveIncreasesPerSide,
              })}
            </Text>
            <Text style={styles.summaryLine}>
              {i18n.t('shapeCounterTotalSummary', {
                from: result.plan.startStitches,
                to: result.plan.endStitches,
              })}
            </Text>
          </View>
        ) : !anyEmpty || result.error !== 'sizeInvalid' ? (
          <Text style={styles.error}>{i18n.t(ERROR_KEYS[result.error])}</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.submit, !result.ok && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={!result.ok}
        >
          <Text style={styles.submitText}>
            {i18n.t(counterId ? 'shapeCounterSave' : 'shapeCounterCreate')}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default observer(ShapeCounterInputScreen);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#fff' },
  content: { paddingHorizontal: 20 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  backButton: { padding: 4, marginRight: 4 },
  headerSpacer: { width: 36 },
  title: { flex: 1, fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  intro: { fontSize: 15, color: '#444', lineHeight: 21, marginBottom: 12 },
  section: {
    fontSize: 17,
    fontWeight: '700',
    color: '#11181C',
    marginTop: 8,
    marginBottom: 10,
  },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 6 },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#11181C',
    marginBottom: 14,
  },
  hint: { fontSize: 13, color: '#666', marginTop: -6, marginBottom: 14 },
  summary: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
    gap: 4,
  },
  summaryLine: { fontSize: 15, color: '#444' },
  summaryStrong: { fontWeight: '700', color: Colors.light.tint },
  error: { fontSize: 15, color: '#B45309', marginTop: 8, marginBottom: 16 },
  submit: {
    backgroundColor: Colors.light.tint,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitDisabled: { opacity: 0.4 },
  submitText: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
