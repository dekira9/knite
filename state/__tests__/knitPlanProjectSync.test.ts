/// <reference types="jest" />

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { applySnapshot } from 'mobx-state-tree';
import introState from '@/state/introState';
import rowCounterState from '@/state/rowCounterState';
import golden from '@/utils/raglan/__tests__/goldenSample.json';
import {
  buildKnitPlanSource,
  getKnitPlanRowInfo,
  type KnitPlanIntroInput,
} from '@/utils/knitPlan';
import {
  chartPositionFromPlan,
  counterDisplayName,
  deleteProjectWithCounter,
  isStandaloneCounter,
  latestProjectPlanCounter,
  renameCounter,
  planPositionFromStop,
  pullPlanCounterFromProject,
  pushPlanCounterToProject,
} from '@/state/knitPlanProjectSync';

const PROJECT_ID = 'p1';

function regularSource() {
  const source = buildKnitPlanSource({
    introFinished: true,
    style: 'regular',
    ...golden,
  } as KnitPlanIntroInput);
  if (!source) {
    throw new Error('golden sample must build a plan');
  }
  return source;
}

function loadGoldenProject() {
  applySnapshot(introState, {
    ...(golden as Record<string, unknown>),
    style: 'regular',
    styleChosen: true,
    introFinished: true,
    activeProjectId: PROJECT_ID,
    savedProjects: [{ id: PROJECT_ID, savedAt: 0, state: {} }],
  });
}

describe('knitPlanProjectSync mapping', () => {
  const source = regularSource();

  it('maps a back chart stop to the raglan phase row', () => {
    expect(planPositionFromStop(source, 'backO', 12)).toEqual({
      phaseIndex: 1,
      count: 11,
    });
    expect(planPositionFromStop(source, 'ribbingO', 3)).toEqual({
      phaseIndex: 0,
      count: 2,
    });
    expect(planPositionFromStop(source, 'backV', 12)).toBeNull();
  });

  it('maps a raglan counter position to all part charts with back stitches', () => {
    const position = chartPositionFromPlan(source, 1, 11);
    const info = getKnitPlanRowInfo(source, 1, 12);
    expect(position).toEqual({
      chartIds: ['backO', 'frontO', 'sleeveO'],
      highlightedRow: 11,
      stitches: info.parts?.back,
    });
  });

  it('keeps the last row when the phase is complete and skips phases without charts', () => {
    expect(chartPositionFromPlan(source, 1, golden.NHFront)?.highlightedRow).toBe(
      golden.NHFront - 1,
    );
    expect(chartPositionFromPlan(source, 2, 3)).toBeNull();
  });
});

describe('knitPlanProjectSync with stores', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    applySnapshot(rowCounterState, { counters: [] });
    loadGoldenProject();
  });

  function startCounter() {
    return rowCounterState.startPlanCounter({
      name: 'Sweater',
      projectId: PROJECT_ID,
      source: regularSource(),
    });
  }

  it('picks up a stop saved on a chart', () => {
    const id = startCounter();
    introState.setChartStoppedRow('sleeveO', 20, 0);
    pullPlanCounterFromProject(id);
    const counter = rowCounterState.getCounter(id);
    expect(counter?.phaseIndex).toBe(1);
    expect(counter?.count).toBe(19);
  });

  it('does not re-apply the same stop after the counter moved on', () => {
    const id = startCounter();
    introState.setChartStoppedRow('backO', 5, 0);
    pullPlanCounterFromProject(id);
    rowCounterState.setPlanPosition(id, 2, 4);
    pullPlanCounterFromProject(id);
    expect(rowCounterState.getCounter(id)?.phaseIndex).toBe(2);
  });

  it('writes counter rows to the charts and the project stop', () => {
    const id = startCounter();
    rowCounterState.setPlanPosition(id, 1, 0);
    rowCounterState.increment(id);
    rowCounterState.increment(id);
    pushPlanCounterToProject(id);

    expect(introState.getChartHighlightedRow('backO', golden.NHFront)).toBe(2);
    expect(introState.getChartHighlightedRow('frontO', golden.NHFront)).toBe(2);
    expect(introState.getChartHighlightedRow('sleeveO', golden.NHFront)).toBe(2);
    expect(introState.getLastChartStopped()).toMatchObject({ chartId: 'backO', row: 3 });

    pullPlanCounterFromProject(id);
    expect(rowCounterState.getCounter(id)?.count).toBe(2);
  });

  it('refreshes a stale plan snapshot from the current calculation', () => {
    const stale = { ...regularSource(), NHFront: 10, Sa: 1 };
    const id = rowCounterState.startPlanCounter({
      name: 'Sweater',
      projectId: PROJECT_ID,
      source: stale,
    });
    pullPlanCounterFromProject(id);
    const source = rowCounterState.getCounter(id)?.planSource;
    expect(source?.NHFront).toBe(golden.NHFront);
    expect(source?.Sa).toBe(golden.Sa);
  });
});

describe('plan counter name follows the sweater project name', () => {
  beforeEach(() => {
    loadGoldenProject();
    applySnapshot(rowCounterState, { counters: [] });
  });

  it('shows the project name, a later rename and falls back to its own name', () => {
    const id = rowCounterState.startPlanCounter({
      name: 'Sweater plan',
      projectId: PROJECT_ID,
      source: regularSource(),
    });
    const counter = () => rowCounterState.getCounter(id)!;
    expect(counterDisplayName(counter())).toBe('Sweater plan');

    introState.renameProject(PROJECT_ID, 'Blue raglan');
    expect(counterDisplayName(counter())).toBe('Blue raglan');

    renameCounter(id, 'Gift for Mom');
    expect(counterDisplayName(counter())).toBe('Gift for Mom');
    expect(introState.projectName).toBe('Gift for Mom');
  });

  it('keeps a simple counter name', () => {
    const id = rowCounterState.addCounter('Sleeve');
    expect(counterDisplayName(rowCounterState.getCounter(id)!)).toBe('Sleeve');
  });
});

describe('which list a counter belongs to', () => {
  beforeEach(() => {
    loadGoldenProject();
    applySnapshot(rowCounterState, { counters: [] });
  });

  it('keeps sweater plan counters out of the Counter tab until the sweater is deleted', () => {
    const simpleId = rowCounterState.addCounter('Socks');
    const planId = rowCounterState.startPlanCounter({
      name: 'Sweater plan',
      projectId: PROJECT_ID,
      source: regularSource(),
    });
    const get = (id: string) => rowCounterState.getCounter(id)!;

    expect(isStandaloneCounter(get(simpleId))).toBe(true);
    expect(isStandaloneCounter(get(planId))).toBe(false);
    expect(latestProjectPlanCounter()?.id).toBe(planId);

    deleteProjectWithCounter(PROJECT_ID);
    expect(rowCounterState.getCounter(planId)).toBeUndefined();
    expect(rowCounterState.getCounter(simpleId)).toBeDefined();
    expect(introState.savedProjects).toHaveLength(0);
    expect(latestProjectPlanCounter()).toBeUndefined();
  });

  it('shows a plan counter whose sweater is already gone as standalone', () => {
    const planId = rowCounterState.startPlanCounter({
      name: 'Old sweater',
      projectId: 'gone',
      source: regularSource(),
    });
    expect(isStandaloneCounter(rowCounterState.getCounter(planId)!)).toBe(true);
  });
});
