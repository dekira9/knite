import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Switch,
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
import { Ionicons } from '@expo/vector-icons';
import i18n from '@/utils/translations';
import rowCounterState from '@/state/rowCounterState';
import { renameCounter } from '@/state/knitPlanProjectSync';
import { Colors } from '@/constants/Colors';
import { track } from '@/utils/analytics';
import {
  buildStepsPlan,
  type StepsPlanError,
  type StepsPlanSource,
  type StepsStageKind,
} from '@/utils/stepsPlan';

type StepsInputRouteParams = {
  StepsCounterInput: { counterId?: string } | undefined;
};

type StageDraft = {
  key: number;
  kind: StepsStageKind;
  stitches: string;
  every: string;
  times: string;
};

const KIND_LABELS: Record<StepsStageKind, string> = {
  increase: 'stepsStageIncrease',
  decrease: 'stepsStageDecrease',
  plain: 'stepsStagePlain',
};

const ERROR_KEYS: Record<StepsPlanError, string> = {
  noStages: 'stepsCounterErrorStageInvalid',
  stageInvalid: 'stepsCounterErrorStageInvalid',
  startInvalid: 'stepsCounterErrorStartInvalid',
  stitchesRunOut: 'stepsCounterErrorStitchesRunOut',
  tooManyRows: 'stepsCounterErrorTooManyRows',
};

function parseCount(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? Number.NaN : Number(trimmed);
}

function isStageEmpty(stage: StageDraft): boolean {
  if (stage.kind === 'plain') {
    return stage.every.trim() === '';
  }
  return [stage.stitches, stage.every, stage.times].some((v) => v.trim() === '');
}

/**
 * Route `StepsCounterInput`: shaping stages copied from a pattern ("increase X sts
 * every Y rows Z times"), creating a `steps` row counter (or editing one, with `counterId`).
 */
export default function StepsCounterInputScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<StepsInputRouteParams, 'StepsCounterInput'>>();
  const counterId = route.params?.counterId;
  const editing = counterId ? rowCounterState.getCounter(counterId) : undefined;
  const initial = editing?.stepsSource ?? null;
  const insets = useSafeAreaInsets();
  const nextKey = useRef(initial?.stages.length ?? 1);

  const [defaultName] = useState(() =>
    i18n.t('stepsCounterDefaultName', { n: rowCounterState.counters.length + 1 }),
  );
  const [nameDraft, setNameDraft] = useState(() => editing?.name ?? '');
  const [startDraft, setStartDraft] = useState(() =>
    initial?.startStitches != null ? String(initial.startStitches) : '',
  );
  const [firstOnFirstRow, setFirstOnFirstRow] = useState(
    () => initial?.firstOnFirstRow ?? false,
  );
  const [stages, setStages] = useState<StageDraft[]>(() =>
    initial
      ? initial.stages.map((s, i) => ({
          key: i,
          kind: s.kind,
          stitches: s.kind === 'plain' ? '' : String(s.stitches),
          every: String(s.every),
          times: s.kind === 'plain' ? '' : String(s.times),
        }))
      : [{ key: 0, kind: 'increase', stitches: '', every: '', times: '' }],
  );

  const updateStage = (key: number, patch: Partial<StageDraft>) =>
    setStages((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const removeStage = (key: number) =>
    setStages((prev) => (prev.length > 1 ? prev.filter((s) => s.key !== key) : prev));
  const addStage = () => {
    const key = nextKey.current++;
    setStages((prev) => [
      ...prev,
      {
        key,
        kind: prev[prev.length - 1]?.kind ?? 'increase',
        stitches: '',
        every: '',
        times: '',
      },
    ]);
  };

  const source: StepsPlanSource = useMemo(
    () => ({
      version: 1,
      startStitches: startDraft.trim() === '' ? null : parseCount(startDraft),
      firstOnFirstRow,
      stages: stages.map((s) =>
        s.kind === 'plain'
          ? { kind: 'plain', stitches: 0, every: parseCount(s.every), times: 1 }
          : {
              kind: s.kind,
              stitches: parseCount(s.stitches),
              every: parseCount(s.every),
              times: parseCount(s.times),
            },
      ),
    }),
    [stages, startDraft, firstOnFirstRow],
  );
  const result = useMemo(() => buildStepsPlan(source), [source]);
  // Do not shout about a stage the knitter has not filled in yet.
  const showError =
    !result.ok &&
    !(
      result.error === 'stageInvalid' &&
      result.stageIndex != null &&
      isStageEmpty(stages[result.stageIndex])
    );

  const handleSubmit = () => {
    if (!result.ok) {
      return;
    }
    const name = nameDraft.trim() || (editing?.name ?? defaultName);
    if (counterId) {
      rowCounterState.setStepsSource(counterId, source);
      if (name !== editing?.name) {
        renameCounter(counterId, name);
      }
      navigation.goBack();
      return;
    }
    const id = rowCounterState.startStepsCounter(name, source);
    if (id) {
      track('counter_created', { source: 'pattern_steps' });
      navigation.dispatch(StackActions.replace('Counter', { counterId: id }));
    }
  };

  const numberField = (
    stage: StageDraft,
    field: 'stitches' | 'every' | 'times',
    labelKey: string,
  ) => (
    <View style={styles.stageField}>
      <Text style={styles.smallLabel}>{i18n.t(labelKey)}</Text>
      <TextInput
        style={styles.input}
        value={stage[field]}
        onChangeText={(text) => updateStage(stage.key, { [field]: text })}
        keyboardType="number-pad"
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
          <Text style={styles.title}>{i18n.t('stepsCounterTitle')}</Text>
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

        <Text style={styles.intro}>{i18n.t('stepsCounterIntro')}</Text>

        <Text style={styles.label}>{i18n.t('stepsCounterStartStitches')}</Text>
        <TextInput
          style={styles.input}
          value={startDraft}
          onChangeText={setStartDraft}
          keyboardType="number-pad"
          returnKeyType="done"
          placeholder="—"
          placeholderTextColor="#9CA3AF"
        />

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{i18n.t('stepsCounterFirstOnFirstRow')}</Text>
          <Switch
            value={firstOnFirstRow}
            onValueChange={setFirstOnFirstRow}
            trackColor={{ true: Colors.light.tint }}
          />
        </View>
        <Text style={styles.hint}>{i18n.t('stepsCounterFirstOnFirstRowHint')}</Text>

        {stages.map((stage, index) => (
          <View key={stage.key} style={styles.stageCard}>
            <View style={styles.stageHeader}>
              <Text style={styles.stageTitle}>
                {i18n.t('stepsStageTitle', { n: index + 1 })}
              </Text>
              {stages.length > 1 ? (
                <TouchableOpacity
                  onPress={() => removeStage(stage.key)}
                  accessibilityLabel={i18n.t('stepsStageRemove')}
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={20} color="#888" />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.kindRow}>
              {(Object.keys(KIND_LABELS) as StepsStageKind[]).map((kind) => (
                <TouchableOpacity
                  key={kind}
                  style={[styles.kindChip, stage.kind === kind && styles.kindChipActive]}
                  onPress={() => updateStage(stage.key, { kind })}
                >
                  <Text
                    style={[
                      styles.kindChipText,
                      stage.kind === kind && styles.kindChipTextActive,
                    ]}
                  >
                    {i18n.t(KIND_LABELS[kind])}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {stage.kind === 'plain' ? (
              <View style={styles.stageFields}>
                {numberField(stage, 'every', 'stepsStageRows')}
              </View>
            ) : (
              <View style={styles.stageFields}>
                {numberField(stage, 'stitches', 'stepsStageStitches')}
                {numberField(stage, 'every', 'stepsStageEvery')}
                {numberField(stage, 'times', 'stepsStageTimes')}
              </View>
            )}
          </View>
        ))}

        <TouchableOpacity style={styles.addStage} onPress={addStage}>
          <Text style={styles.addStageText}>{i18n.t('stepsStageAdd')}</Text>
        </TouchableOpacity>

        {result.ok ? (
          <View style={styles.summary}>
            <Text style={[styles.summaryLine, styles.summaryStrong]}>
              {i18n.t('stepsCounterTotalRows', { rows: result.plan.rows })}
            </Text>
            {result.plan.startStitches != null && result.plan.endStitches != null ? (
              <Text style={styles.summaryLine}>
                {i18n.t('stepsCounterStitchesFromTo', {
                  from: result.plan.startStitches,
                  to: result.plan.endStitches,
                })}
              </Text>
            ) : null}
          </View>
        ) : showError ? (
          <Text style={styles.error}>
            {i18n.t(ERROR_KEYS[result.error], { n: (result.stageIndex ?? 0) + 1 })}
          </Text>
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
  intro: { fontSize: 15, color: '#444', lineHeight: 21, marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 6 },
  smallLabel: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 4 },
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
    backgroundColor: '#fff',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#11181C' },
  hint: { fontSize: 13, color: '#666', marginTop: 4, marginBottom: 16, lineHeight: 18 },
  stageCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 14,
    paddingBottom: 0,
    marginBottom: 12,
  },
  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  stageTitle: { fontSize: 16, fontWeight: '700', color: '#11181C' },
  kindRow: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  kindChip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.light.tint,
  },
  kindChipActive: { backgroundColor: Colors.light.tint },
  kindChipText: { fontSize: 14, fontWeight: '600', color: Colors.light.tint },
  kindChipTextActive: { color: '#fff' },
  stageFields: { flexDirection: 'row', gap: 8 },
  stageField: { flex: 1 },
  addStage: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.light.tint,
    alignItems: 'center',
    marginBottom: 16,
  },
  addStageText: { color: Colors.light.tint, fontSize: 16, fontWeight: '600' },
  summary: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 16,
    marginBottom: 16,
    gap: 4,
  },
  summaryLine: { fontSize: 15, color: '#444' },
  summaryStrong: { fontWeight: '700', color: Colors.light.tint },
  error: { fontSize: 15, color: '#B45309', marginBottom: 16 },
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
