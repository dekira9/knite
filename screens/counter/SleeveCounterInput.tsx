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
import { convertShapeDraft, parseShapeNumber } from '@/utils/shapePlan';
import {
  buildSleevePlan,
  type SleevePlanError,
  type SleevePlanSource,
} from '@/utils/sleevePlan';
import { SleeveDiagram } from './counterParts/SleeveDiagram';
import { stageSummary } from './counterParts/StepsCounterBody';

type SleeveInputRouteParams = {
  SleeveCounterInput: { counterId?: string } | undefined;
};

type FieldId =
  | 'stitchDensity'
  | 'rowDensity'
  | 'topStitches'
  | 'cuffWidth'
  | 'length'
  | 'straightTop'
  | 'straightBottom';

type Drafts = Record<FieldId, string>;

const ERROR_KEYS: Record<SleevePlanError, string> = {
  densityInvalid: 'shapeCounterErrorDensityInvalid',
  sizeInvalid: 'shapeCounterErrorSizeInvalid',
  topInvalid: 'sleeveCounterErrorTopInvalid',
  cuffTooWide: 'sleeveCounterErrorCuffTooWide',
  straightTooLong: 'sleeveCounterErrorStraightTooLong',
  tooSteep: 'sleeveCounterErrorTooSteep',
};

function draftsFrom(
  source: SleevePlanSource | null | undefined,
  isMetric: boolean,
): Drafts {
  const s = (v: number | undefined) => (v != null ? String(v) : '');
  return {
    stitchDensity: s(source?.stitchDensity),
    rowDensity: s(source?.rowDensity),
    topStitches: s(source?.topStitches),
    cuffWidth: s(source?.cuffWidth),
    length: s(source?.length),
    straightTop: source ? String(source.straightTop) : defaultStraight(isMetric).top,
    straightBottom: source ? String(source.straightBottom) : defaultStraight(isMetric).bottom,
  };
}

/** Usual straight parts: a bit below the underarm, more above the cuff. */
function defaultStraight(isMetric: boolean): { top: string; bottom: string } {
  return isMetric ? { top: '2', bottom: '5' } : { top: '1', bottom: '2' };
}

/**
 * Typed values re-expressed after the app's measurement system was switched;
 * untouched straight-part defaults become the other system's defaults.
 */
function convertDrafts(
  drafts: Drafts,
  from: SleevePlanSource['measurementSystem'],
  to: SleevePlanSource['measurementSystem'],
): Drafts {
  const length = (text: string) => convertShapeDraft(text, 'length', from, to);
  const density = (text: string) => convertShapeDraft(text, 'density', from, to);
  const oldDefaults = defaultStraight(from === 'metric');
  const newDefaults = defaultStraight(to === 'metric');
  return {
    ...drafts,
    stitchDensity: density(drafts.stitchDensity),
    rowDensity: density(drafts.rowDensity),
    cuffWidth: length(drafts.cuffWidth),
    length: length(drafts.length),
    straightTop:
      drafts.straightTop === oldDefaults.top ? newDefaults.top : length(drafts.straightTop),
    straightBottom:
      drafts.straightBottom === oldDefaults.bottom
        ? newDefaults.bottom
        : length(drafts.straightBottom),
  };
}

/**
 * Route `SleeveCounterInput`: gauge, sleeve stitches at the underarm, cuff and
 * length; creates a `steps` counter with the decreases spread along the sleeve
 * (or edits one, with `counterId`). A new counter follows the app's measurement
 * system live; an edited one keeps its own.
 */
function SleeveCounterInputScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<SleeveInputRouteParams, 'SleeveCounterInput'>>();
  const counterId = route.params?.counterId;
  const editing = counterId ? rowCounterState.getCounter(counterId) : undefined;
  const insets = useSafeAreaInsets();

  const measurementSystem: SleevePlanSource['measurementSystem'] =
    editing?.sleeveSource?.measurementSystem ??
    (onboardingState.measurementSystem === 'imperial' ? 'imperial' : 'metric');
  const isMetric = measurementSystem === 'metric';
  const unit = i18n.t(isMetric ? 'shapeUnitCm' : 'shapeUnitIn');

  const [drafts, setDrafts] = useState<Drafts>(() =>
    draftsFrom(editing?.sleeveSource, isMetric),
  );
  const [draftsSystem, setDraftsSystem] = useState(measurementSystem);
  if (draftsSystem !== measurementSystem) {
    setDraftsSystem(measurementSystem);
    setDrafts((prev) => convertDrafts(prev, draftsSystem, measurementSystem));
  }
  const [defaultName] = useState(() =>
    i18n.t('sleeveCounterDefaultName', { n: rowCounterState.counters.length + 1 }),
  );
  const [nameDraft, setNameDraft] = useState(() => editing?.name ?? '');
  const setField = (id: FieldId) => (text: string) =>
    setDrafts((prev) => ({ ...prev, [id]: text }));

  const source: SleevePlanSource = useMemo(
    () => ({
      version: 1,
      measurementSystem,
      stitchDensity: parseShapeNumber(drafts.stitchDensity),
      rowDensity: parseShapeNumber(drafts.rowDensity),
      topStitches: parseShapeNumber(drafts.topStitches),
      cuffWidth: parseShapeNumber(drafts.cuffWidth),
      length: parseShapeNumber(drafts.length),
      straightTop: parseShapeNumber(drafts.straightTop),
      straightBottom: parseShapeNumber(drafts.straightBottom),
    }),
    [drafts, measurementSystem],
  );
  const result = useMemo(() => buildSleevePlan(source), [source]);
  const anyEmpty = Object.values(drafts).some((v) => v.trim() === '');

  const handleSubmit = () => {
    if (!result.ok) {
      return;
    }
    const name = nameDraft.trim() || (editing?.name ?? defaultName);
    if (counterId) {
      rowCounterState.setStepsSource(counterId, result.plan.steps, source);
      if (name !== editing?.name) {
        renameCounter(counterId, name);
      }
      navigation.goBack();
      return;
    }
    const id = rowCounterState.startStepsCounter(name, result.plan.steps, source);
    if (id) {
      track('counter_created', { source: 'sleeve_decreases' });
      navigation.dispatch(StackActions.replace('Counter', { counterId: id }));
    }
  };

  const field = (id: FieldId, label: string, decimal = true, hintKey?: string) => (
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
      {hintKey ? <Text style={styles.hint}>{i18n.t(hintKey)}</Text> : null}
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
          <Text style={styles.title}>{i18n.t('sleeveCounterTitle')}</Text>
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

        <Text style={styles.intro}>{i18n.t('sleeveCounterIntro')}</Text>
        <SleeveDiagram />

        <Text style={styles.section}>{i18n.t('shapeCounterGauge')}</Text>
        {field('stitchDensity', i18n.t(isMetric ? 'stitchDensityCM' : 'stitchDensityIN'))}
        {field('rowDensity', i18n.t(isMetric ? 'rowDensityCM' : 'rowDensityIN'))}

        <Text style={styles.section}>{i18n.t('sleeveCounterSizes')}</Text>
        {field('topStitches', i18n.t('sleeveCounterTopStitches'), false)}
        {field('cuffWidth', i18n.t('sleeveCounterCuffWidth', { unit }), true, 'sleeveCounterCuffHint')}
        {field('length', i18n.t('sleeveCounterLength', { unit }), true, 'sleeveCounterLengthHint')}
        {field('straightTop', i18n.t('sleeveCounterStraightTop', { unit }))}
        {field('straightBottom', i18n.t('sleeveCounterStraightBottom', { unit }))}

        {result.ok ? (
          <View style={styles.summary}>
            <Text style={styles.summaryLine}>
              {i18n.t('sleeveCounterCuffStitches', { count: result.plan.cuffStitches })}
            </Text>
            <Text style={styles.summaryLine}>
              {i18n.t('sleeveCounterDecreases', { count: result.plan.decreaseRows })}
            </Text>
            <Text style={[styles.summaryLine, styles.summaryStrong]}>
              {i18n.t('stepsCounterTotalRows', { rows: result.plan.rows })}
            </Text>
            <Text style={[styles.summaryLine, styles.planTitle]}>
              {i18n.t('sleeveCounterPlanTitle')}
            </Text>
            {result.plan.steps.stages.map((stage, index) => (
              <Text key={index} style={styles.summaryLine}>
                {`${index + 1}. ${stageSummary(stage)}`}
              </Text>
            ))}
          </View>
        ) : !anyEmpty ? (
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

export default observer(SleeveCounterInputScreen);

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
  planTitle: { fontWeight: '700', color: '#11181C', marginTop: 8 },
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
