import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import i18n from '@/utils/translations';
import introState from '@/state/introState';
import { toRaglanStyleId } from '@/constants/samplePresets';
import { raglanStyleLabel } from '@/utils/raglanStyleLabel';
import { track } from '@/utils/analytics';

/** Fields of a saved project's snapshot that the project lists read. */
export type SavedProjectState = {
  style?: string;
  chestCircumference?: string;
  garmentFitFor?: string;
  usesSampleMeasurements?: boolean;
  introFinished?: boolean;
  projectName?: string;
  lastChartStoppedId?: string | null;
  lastChartStoppedRow?: number;
  lastChartStoppedStitches?: number;
};

export function savedProjectState(id: string): SavedProjectState | undefined {
  const project = introState.savedProjects.find((p) => p.id === id);
  return project?.state as SavedProjectState | undefined;
}

export function projectMetaLabel(state: SavedProjectState) {
  const styleLabel = raglanStyleLabel(state.style);
  const genderLabel =
    state.garmentFitFor === 'men'
      ? i18n.t('garmentFitForMen')
      : i18n.t('garmentFitForWomen');
  const chest = state.chestCircumference ?? '';
  const base = `${styleLabel} · ${genderLabel}`;
  return chest ? `${base} · ${chest} cm` : base;
}

function stopPlaceFromChartId(chartId?: string | null) {
  if (!chartId) return null;
  if (chartId.startsWith('ribbing')) return i18n.t('collar');
  if (chartId.startsWith('back')) return i18n.t('back');
  if (chartId.startsWith('front')) return i18n.t('front');
  if (chartId.startsWith('sleeve')) return i18n.t('sleeve');
  return chartId;
}

/** "Stop: Back, 12 rows", or null when the project has no saved stop. */
export function projectStopText(state: SavedProjectState): string | null {
  const stopPlace = stopPlaceFromChartId(state.lastChartStoppedId);
  const hasStop =
    !!state.lastChartStoppedId &&
    !!stopPlace &&
    typeof state.lastChartStoppedRow === 'number' &&
    state.lastChartStoppedRow >= 1;
  return hasStop
    ? `${i18n.t('stop')}: ${stopPlace}, ${state.lastChartStoppedRow} ${i18n.t('rows')}`
    : null;
}

/**
 * Restores a saved project into `introState` and opens it: the result when the
 * measurements are finished, otherwise the wizard (back returns to `returnTo`).
 */
export function openSavedProject(
  navigation: NavigationProp<ParamListBase>,
  id: string,
  returnTo: string,
) {
  const state = savedProjectState(id);
  track('project_opened', {
    style: toRaglanStyleId(state?.style),
    finished: Boolean(state?.introFinished),
    source: returnTo,
  });
  introState.restoreProject(id);
  if (state?.introFinished) {
    navigation.navigate('Result');
  } else {
    navigation.navigate('Input', {
      screen: 'Head',
      params: { returnTo },
    });
  }
}
