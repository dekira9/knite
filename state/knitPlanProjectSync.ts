// Keeps a knit-by-plan row counter and its project's chart positions in step.
// Charts (ribbing, back, front, sleeve) save a stop on the project; the plan
// counter reads it on open and writes its own position back on every change,
// so both always show the same row and stitch count.
import introState from '@/state/introState';
import rowCounterState from '@/state/rowCounterState';
import { RAGLAN_CHART_IDS } from '@/screens/styles/raglan/chartIds';
import {
  buildKnitPlan,
  buildKnitPlanSource,
  getKnitPlanRowInfo,
  type KnitPlanIntroInput,
  type KnitPlanPhaseId,
  type KnitPlanSource,
} from '@/utils/knitPlan';

type StyleId = KnitPlanSource['style'];

/** Chart phases: the stop chart comes first, the rest move along with it. */
const PHASE_CHARTS: Record<StyleId, Partial<Record<KnitPlanPhaseId, string[]>>> = {
  regular: {
    neckband: [RAGLAN_CHART_IDS.ribbingO],
    raglanIncreases: [
      RAGLAN_CHART_IDS.backO,
      RAGLAN_CHART_IDS.frontO,
      RAGLAN_CHART_IDS.sleeveO,
    ],
  },
  'v-neck': {
    neckband: [RAGLAN_CHART_IDS.ribbingV],
    raglanIncreases: [
      RAGLAN_CHART_IDS.backV,
      RAGLAN_CHART_IDS.frontV,
      RAGLAN_CHART_IDS.sleeveV,
    ],
  },
};

export function stopKey(chartId: string, row: number): string {
  return `${chartId}:${row}`;
}

/** Phase of the plan a chart stop belongs to, or null for a chart of another style. */
export function phaseForChart(style: StyleId, chartId: string): KnitPlanPhaseId | null {
  const charts = PHASE_CHARTS[style];
  for (const phase of Object.keys(charts) as KnitPlanPhaseId[]) {
    if (charts[phase]?.includes(chartId)) {
      return phase;
    }
  }
  return null;
}

/**
 * Plan position for a chart stop. A stop on row R means the knitter is on row R,
 * which the counter shows as "row R of N" (R - 1 rows counted).
 */
export function planPositionFromStop(
  source: KnitPlanSource,
  chartId: string,
  row: number,
): { phaseIndex: number; count: number } | null {
  const phaseId = phaseForChart(source.style, chartId);
  if (!phaseId || !Number.isFinite(row) || row < 1) {
    return null;
  }
  const plan = buildKnitPlan(source);
  const phaseIndex = plan.phases.findIndex((p) => p.id === phaseId);
  if (phaseIndex < 0) {
    return null;
  }
  return { phaseIndex, count: Math.floor(row) - 1 };
}

/** Chart position and stop for a plan counter position, or null outside chart phases. */
export function chartPositionFromPlan(
  source: KnitPlanSource,
  phaseIndex: number,
  count: number,
): { chartIds: string[]; highlightedRow: number; stitches: number } | null {
  const plan = buildKnitPlan(source);
  const phase = plan.phases[phaseIndex];
  if (!phase || phase.rows == null || phase.rows <= 0) {
    return null;
  }
  const chartIds = PHASE_CHARTS[source.style][phase.id];
  if (!chartIds || chartIds.length === 0) {
    return null;
  }
  const highlightedRow = Math.min(Math.max(count, 0), phase.rows - 1);
  const info = getKnitPlanRowInfo(source, phaseIndex, highlightedRow + 1);
  const stitches =
    phase.id === 'raglanIncreases'
      ? info.parts?.back ?? 0
      : info.totalStitchesAfter ?? 0;
  return { chartIds, highlightedRow, stitches };
}

/** "Project name" the knitter typed for a saved sweater, or '' when it has none. */
export function savedProjectName(projectId: string | null | undefined): string {
  if (projectId == null) {
    return '';
  }
  const saved = introState.savedProjects.find((p) => p.id === projectId);
  const state: unknown = saved?.state;
  if (typeof state === 'object' && state !== null && 'projectName' in state) {
    const value = state.projectName;
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  if (introState.activeProjectId === projectId) {
    return introState.projectName.trim();
  }
  return '';
}

/**
 * Title of a counter: a plan counter follows its sweater's project name (so a later
 * rename shows up), falling back to the name it was created with.
 */
export function counterDisplayName(counter: {
  kind: string;
  name: string;
  projectId?: string | null;
}): string {
  if (counter.kind === 'plan') {
    const projectName = savedProjectName(counter.projectId);
    if (projectName) {
      return projectName;
    }
  }
  return counter.name;
}

/** Saved sweater project with this id still exists. */
export function projectExists(projectId: string | null | undefined): boolean {
  return projectId != null && introState.savedProjects.some((p) => p.id === projectId);
}

/**
 * Counter that lives on its own (Counter tab): a simple counter, or a plan counter
 * whose sweater project is gone. Plan counters of saved sweaters live in Projects.
 */
export function isStandaloneCounter(counter: {
  kind: string;
  projectId?: string | null;
}): boolean {
  return counter.kind !== 'plan' || !projectExists(counter.projectId);
}

/** Most recently knitted plan counter of a saved sweater, for "continue knitting". */
export function latestProjectPlanCounter() {
  return rowCounterState.sortedCounters.find(
    (c) => c.kind === 'plan' && projectExists(c.projectId),
  );
}

/** Deletes a saved sweater project together with its plan counter. */
export function deleteProjectWithCounter(projectId: string): void {
  const counter = rowCounterState.findPlanCounterByProject(projectId);
  if (counter) {
    rowCounterState.removeCounter(counter.id);
  }
  introState.deleteProject(projectId);
}

/** Renames a counter; a plan counter also renames its sweater project. */
export function renameCounter(counterId: string, name: string): void {
  const counter = rowCounterState.getCounter(counterId);
  if (!counter) {
    return;
  }
  rowCounterState.rename(counterId, name);
  if (
    counter.kind === 'plan' &&
    counter.projectId &&
    introState.savedProjects.some((p) => p.id === counter.projectId)
  ) {
    introState.renameProject(counter.projectId, name);
  }
}

function sameSource(a: KnitPlanSource | null | undefined, b: KnitPlanSource): boolean {
  return a != null && JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Brings a plan counter up to date with its project: makes the project active,
 * refreshes the plan from the current calculation and applies a newer chart stop.
 */
export function pullPlanCounterFromProject(counterId: string): void {
  const counter = rowCounterState.getCounter(counterId);
  if (!counter || counter.kind !== 'plan' || !counter.projectId) {
    return;
  }
  const projectId = counter.projectId;
  if (introState.activeProjectId !== projectId) {
    if (!introState.savedProjects.some((p) => p.id === projectId)) {
      return;
    }
    introState.restoreProject(projectId);
  }

  const fresh = buildKnitPlanSource(introState as unknown as KnitPlanIntroInput);
  if (fresh && !sameSource(counter.planSource, fresh)) {
    rowCounterState.setPlanSource(counterId, fresh);
  }
  const source = rowCounterState.getCounter(counterId)?.planSource;
  if (!source) {
    return;
  }

  const stop = introState.getLastChartStopped();
  if (!stop.chartId || stop.row < 1) {
    return;
  }
  const key = stopKey(stop.chartId, stop.row);
  if (key === counter.syncedStopKey) {
    return;
  }
  const position = planPositionFromStop(source, stop.chartId, stop.row);
  if (position) {
    rowCounterState.setPlanPosition(counterId, position.phaseIndex, position.count);
  }
  rowCounterState.setSyncedStopKey(counterId, key);
}

/** Writes the plan counter position to its (active) project's charts and stop. */
export function pushPlanCounterToProject(counterId: string): void {
  const counter = rowCounterState.getCounter(counterId);
  if (
    !counter ||
    counter.kind !== 'plan' ||
    !counter.projectId ||
    !counter.planSource ||
    introState.activeProjectId !== counter.projectId
  ) {
    return;
  }
  const position = chartPositionFromPlan(
    counter.planSource,
    counter.phaseIndex,
    counter.count,
  );
  if (!position) {
    return;
  }
  const [stopChartId] = position.chartIds;
  introState.setKnittingPosition(
    position.chartIds,
    position.highlightedRow,
    stopChartId,
    position.stitches,
  );
  rowCounterState.setSyncedStopKey(
    counterId,
    stopKey(stopChartId, position.highlightedRow + 1),
  );
}
