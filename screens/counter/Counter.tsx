import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import {
  useFocusEffect,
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
import * as Haptics from 'expo-haptics';
import i18n from '@/utils/translations';
import rowCounterState from '@/state/rowCounterState';
import {
  pullPlanCounterFromProject,
  pushPlanCounterToProject,
  counterDisplayName,
  renameCounter,
} from '@/state/knitPlanProjectSync';
import { Colors } from '@/constants/Colors';
import { track } from '@/utils/analytics';
import {
  buildKnitPlan,
  getKnitPlanRowInfo,
  type KnitPlanSource,
} from '@/utils/knitPlan';
import { counterScreenStyles as styles } from './counterParts/counterScreenStyles';
import { buildShapePlan, getShapeRowInfo } from '@/utils/shapePlan';
import { buildStepsPlan, getStepsRowInfo } from '@/utils/stepsPlan';
import { PlanCounterBody } from './counterParts/PlanCounterBody';
import { ShapeCounterBody } from './counterParts/ShapeCounterBody';
import { SimpleCounterBody } from './counterParts/SimpleCounterBody';
import { StepsCounterBody } from './counterParts/StepsCounterBody';

type CounterRouteParams = {
  Counter: { counterId: string };
};

function isPlanSourceValid(
  source: KnitPlanSource | null | undefined,
): source is KnitPlanSource {
  return source != null && source.version === 1;
}

export default observer(function CounterScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<CounterRouteParams, 'Counter'>>();
  const { counterId } = route.params;
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const counter = rowCounterState.getCounter(counterId);
  const displayName = counter ? counterDisplayName(counter) : '';

  const [targetDraft, setTargetDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');

  const planActive =
    counter?.kind === 'plan' && isPlanSourceValid(counter.planSource);
  const planBroken = counter?.kind === 'plan' && !planActive;

  const plan = useMemo(() => {
    if (!planActive || !counter?.planSource) {
      return null;
    }
    return buildKnitPlan(counter.planSource);
  }, [planActive, counter?.planSource]);

  const currentPhase = plan?.phases[counter?.phaseIndex ?? 0];

  const shapePlan = useMemo(() => {
    if (counter?.kind !== 'shape' || counter.shapeSource == null) {
      return null;
    }
    const result = buildShapePlan(counter.shapeSource);
    return result.ok ? result.plan : null;
  }, [counter?.kind, counter?.shapeSource]);

  const stepsPlan = useMemo(() => {
    if (counter?.kind !== 'steps' || counter.stepsSource == null) {
      return null;
    }
    const result = buildStepsPlan(counter.stepsSource);
    return result.ok ? result.plan : null;
  }, [counter?.kind, counter?.stepsSource]);

  // Not memoized on `counter`: the MST node keeps its identity when `count` changes,
  // so a memo would keep the old row until the screen remounts.
  const rowsDone = counter?.count ?? 0;
  let rowAboutToKnit = 1;
  if (planActive && currentPhase) {
    rowAboutToKnit =
      currentPhase.rows != null && currentPhase.rows > 0
        ? Math.min(rowsDone + 1, currentPhase.rows)
        : rowsDone + 1;
  }

  const rowInfo = useMemo(() => {
    if (!planActive || !counter?.planSource) {
      return null;
    }
    return getKnitPlanRowInfo(
      counter.planSource,
      counter.phaseIndex,
      rowAboutToKnit,
    );
  }, [planActive, counter?.planSource, counter?.phaseIndex, rowAboutToKnit]);

  // Catch up with stops saved on the charts while this screen was away.
  useFocusEffect(
    useCallback(() => {
      pullPlanCounterFromProject(counterId);
    }, [counterId]),
  );

  useEffect(() => {
    track('counter_opened');
    if (!rowCounterState.getCounter(counterId)) {
      navigation.goBack();
    }
  }, [counterId, navigation]);

  useEffect(() => {
    if (!counter) {
      return;
    }
    setTargetDraft(counter.target != null ? String(counter.target) : '');
    setNoteDraft(counter.note);
    setRenameDraft(displayName);
  }, [counter?.id, counter?.target, counter?.note, displayName]);

  const commitTarget = useCallback(() => {
    if (!counter || planActive) {
      return;
    }
    const trimmed = targetDraft.trim();
    if (trimmed === '') {
      rowCounterState.setTarget(counterId, null);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setTargetDraft(counter.target != null ? String(counter.target) : '');
      return;
    }
    rowCounterState.setTarget(counterId, parsed);
  }, [counter, counterId, targetDraft, planActive]);

  const commitNote = useCallback(() => {
    if (!counter) {
      return;
    }
    rowCounterState.setNote(counterId, noteDraft);
  }, [counter, counterId, noteDraft]);

  const shapeRowInfo = shapePlan
    ? getShapeRowInfo(shapePlan, rowsDone + 1)
    : null;
  const stepsRowInfo =
    stepsPlan && counter?.stepsSource
      ? getStepsRowInfo(counter.stepsSource, stepsPlan, rowsDone + 1)
      : null;

  const runIncrementHaptic = useCallback(() => {
    if (shapeRowInfo || stepsRowInfo) {
      void Haptics.impactAsync(
        shapeRowInfo?.isIncreaseRow || stepsRowInfo?.isChangeRow
          ? Haptics.ImpactFeedbackStyle.Heavy
          : Haptics.ImpactFeedbackStyle.Light,
      );
      return;
    }
    if (planActive && rowInfo?.phaseId === 'raglanIncreases') {
      void Haptics.impactAsync(
        rowInfo.isIncreaseRow
          ? Haptics.ImpactFeedbackStyle.Heavy
          : Haptics.ImpactFeedbackStyle.Light,
      );
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [planActive, rowInfo, shapeRowInfo, stepsRowInfo]);

  const handleIncrement = () => {
    if (!counter) {
      return;
    }
    const prevCount = counter.count;
    rowCounterState.increment(counterId);
    pushPlanCounterToProject(counterId);
    runIncrementHaptic();
    const fixedRows = shapePlan?.rows ?? stepsPlan?.rows;
    if (fixedRows != null) {
      if (prevCount + 1 === fixedRows) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      return;
    }
    if (!planActive) {
      if (counter.target != null && counter.count === counter.target) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      return;
    }
    if (
      currentPhase?.rows != null &&
      currentPhase.rows > 0 &&
      prevCount + 1 === currentPhase.rows
    ) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const promptRename = () => {
    if (!counter) {
      return;
    }
    if (Platform.OS === 'ios' && Alert.prompt) {
      Alert.prompt(
        i18n.t('rowCounterRename'),
        undefined,
        [
          { text: i18n.t('cancel'), style: 'cancel' },
          {
            text: i18n.t('rowCounterRename'),
            onPress: (value?: string) => {
              const name = (value ?? '').trim();
              if (name) {
                renameCounter(counterId, name);
              }
            },
          },
        ],
        'plain-text',
        displayName,
      );
    } else {
      setRenameDraft(displayName);
      setRenaming(true);
    }
  };

  const commitRename = () => {
    const name = renameDraft.trim();
    if (name) {
      renameCounter(counterId, name);
    }
    setRenaming(false);
  };

  const handleDelete = () => {
    Alert.alert(
      i18n.t('rowCounterDelete'),
      i18n.t('rowCounterDeleteConfirm'),
      [
        { text: i18n.t('cancel'), style: 'cancel' },
        {
          text: i18n.t('rowCounterDelete'),
          style: 'destructive',
          onPress: () => {
            rowCounterState.removeCounter(counterId);
            navigation.goBack();
          },
        },
      ],
    );
  };

  const handleReset = () => {
    Alert.alert(i18n.t('rowCounterReset'), i18n.t('rowCounterResetConfirm'), [
      { text: i18n.t('cancel'), style: 'cancel' },
      {
        text: i18n.t('rowCounterReset'),
        style: 'destructive',
        onPress: () => {
          rowCounterState.resetCount(counterId);
          pushPlanCounterToProject(counterId);
        },
      },
    ]);
  };

  if (!counter) {
    return null;
  }

  const tapHeight = windowHeight * 0.45;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.container, { paddingTop: insets.top }]}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <StatusBar style="dark" />

        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => {
              commitTarget();
              commitNote();
              navigation.goBack();
            }}
            accessibilityLabel={i18n.t('goBack')}
          >
            <Ionicons name="chevron-back" size={28} color={Colors.light.tint} />
          </TouchableOpacity>

          {renaming ? (
            <TextInput
              style={styles.nameInput}
              value={renameDraft}
              onChangeText={setRenameDraft}
              onBlur={commitRename}
              onSubmitEditing={commitRename}
              autoFocus
              returnKeyType="done"
            />
          ) : (
            <TouchableOpacity style={styles.nameWrap} onPress={promptRename}>
              <Text style={styles.nameText} numberOfLines={2}>
                {displayName}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.headerIcon}
            onPress={handleDelete}
            accessibilityLabel={i18n.t('rowCounterDelete')}
          >
            <Ionicons name="trash-outline" size={22} color="#888" />
          </TouchableOpacity>
        </View>

        {planBroken ? (
          <Text style={styles.missingProject}>
            {i18n.t('knitPlanProjectMissing')}
          </Text>
        ) : null}

        {planActive && plan && counter.planSource ? (
          <PlanCounterBody
            counterId={counterId}
            phaseIndex={counter.phaseIndex}
            count={counter.count}
            plan={plan}
            planSource={counter.planSource}
            rowAboutToKnit={rowAboutToKnit}
            rowInfo={rowInfo}
            tapHeight={tapHeight}
            onIncrement={handleIncrement}
            onNextPhase={() => {
              rowCounterState.nextPhase(counterId);
              pushPlanCounterToProject(counterId);
            }}
          />
        ) : shapePlan && shapeRowInfo ? (
          <ShapeCounterBody
            count={counter.count}
            plan={shapePlan}
            rowInfo={shapeRowInfo}
            tapHeight={tapHeight}
            onIncrement={handleIncrement}
            onEdit={() =>
              navigation.navigate('ShapeCounterInput', { counterId })
            }
            onOpenChart={() =>
              navigation.navigate('ShapeCounterChart', { counterId })
            }
          />
        ) : stepsPlan && stepsRowInfo && counter.stepsSource ? (
          <StepsCounterBody
            count={counter.count}
            plan={stepsPlan}
            stageCount={counter.stepsSource.stages.length}
            rowInfo={stepsRowInfo}
            tapHeight={tapHeight}
            onIncrement={handleIncrement}
            onOpenChart={
              stepsPlan.startStitches != null
                ? () => navigation.navigate('StepsCounterChart', { counterId })
                : undefined
            }
            editLabelKey={
              counter.sleeveSource ? 'sleeveCounterEdit' : 'stepsCounterEdit'
            }
            onEdit={() =>
              navigation.navigate(
                counter.sleeveSource ? 'SleeveCounterInput' : 'StepsCounterInput',
                { counterId },
              )
            }
          />
        ) : (
          <SimpleCounterBody
            count={counter.count}
            target={counter.target}
            tapHeight={tapHeight}
            onIncrement={handleIncrement}
          />
        )}

        <View style={styles.secondaryRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => {
              rowCounterState.decrement(counterId);
              pushPlanCounterToProject(counterId);
            }}
          >
            <Text style={styles.secondaryButtonText}>−1</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleReset}
          >
            <Text style={styles.secondaryButtonText}>
              {i18n.t('rowCounterReset')}
            </Text>
          </TouchableOpacity>
        </View>

        {counter.kind === 'simple' ? (
          <>
            <Text style={styles.fieldLabel}>{i18n.t('rowCounterTarget')}</Text>
            <TextInput
              style={styles.fieldInput}
              value={targetDraft}
              onChangeText={setTargetDraft}
              onBlur={commitTarget}
              onSubmitEditing={commitTarget}
              keyboardType="number-pad"
              returnKeyType="done"
              placeholder="—"
              placeholderTextColor="#9CA3AF"
            />
          </>
        ) : null}

        <Text style={styles.fieldLabel}>{i18n.t('rowCounterNote')}</Text>
        <TextInput
          style={[styles.fieldInput, styles.noteInput]}
          value={noteDraft}
          onChangeText={setNoteDraft}
          onBlur={commitNote}
          multiline
          placeholder={i18n.t('rowCounterNotePlaceholder')}
          placeholderTextColor="#9CA3AF"
          textAlignVertical="top"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
});
