import { types, getSnapshot } from 'mobx-state-tree';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  buildKnitPlan,
  getPhaseRowLimit,
  type KnitPlanPhaseId,
  type KnitPlanSource,
} from '@/utils/knitPlan';
import { buildShapePlan, type ShapePlanSource } from '@/utils/shapePlan';
import { buildStepsPlan, type StepsPlanSource } from '@/utils/stepsPlan';
import type { SleevePlanSource } from '@/utils/sleevePlan';

const ROW_COUNTERS_KEY = 'rowCounters';

function newCounterId(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  );
}

function isValidTarget(value: number | null): boolean {
  if (value === null) {
    return true;
  }
  return Number.isInteger(value) && value > 0;
}

const RowCounter = types.model('RowCounter', {
  id: types.identifier,
  name: types.string,
  count: types.optional(types.number, 0),
  target: types.maybeNull(types.number),
  note: types.optional(types.string, ''),
  createdAt: types.number,
  updatedAt: types.number,
  kind: types.optional(types.enumeration(['simple', 'plan', 'shape', 'steps']), 'simple'),
  planSource: types.optional(
    types.maybeNull(types.frozen<KnitPlanSource>()),
    null,
  ),
  /** Trapezoid drawing of a `shape` counter; its row count R is kept in `target`. */
  shapeSource: types.optional(
    types.maybeNull(types.frozen<ShapePlanSource>()),
    null,
  ),
  /** Pattern stages of a `steps` counter; its row count is kept in `target`. */
  stepsSource: types.optional(
    types.maybeNull(types.frozen<StepsPlanSource>()),
    null,
  ),
  /** Sleeve sizes a `steps` counter was built from (edited on `SleeveCounterInput`). */
  sleeveSource: types.optional(
    types.maybeNull(types.frozen<SleevePlanSource>()),
    null,
  ),
  projectId: types.optional(types.maybeNull(types.string), null),
  phaseIndex: types.optional(types.number, 0),
  /** Last project stop (`chartId:row`) this plan counter already applied or wrote. */
  syncedStopKey: types.optional(types.maybeNull(types.string), null),
});

const RowCounterState = types
  .model({
    counters: types.array(RowCounter),
  })
  .views((self) => ({
    get sortedCounters() {
      return [...self.counters].sort((a, b) => b.updatedAt - a.updatedAt);
    },
    getCounter(id: string) {
      return self.counters.find((c) => c.id === id);
    },
    findPlanCounterByProject(projectId: string) {
      return self.counters.find(
        (c) => c.kind === 'plan' && c.projectId === projectId,
      );
    },
    progressFor(id: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter) {
        return null;
      }
      if (counter.kind !== 'plan' || counter.planSource == null) {
        return {
          kind: 'simple' as const,
          phaseId: null,
          phaseIndex: 0,
          phaseCount: 0,
          rowsDone: counter.count,
          totalRows: counter.target,
        };
      }
      const plan = buildKnitPlan(counter.planSource);
      const phase = plan.phases[counter.phaseIndex];
      return {
        kind: 'plan' as const,
        phaseId: phase?.id ?? null,
        phaseIndex: counter.phaseIndex,
        phaseCount: plan.phases.length,
        rowsDone: counter.count,
        totalRows: phase?.rows ?? null,
      };
    },
  }))
  .actions((self) => ({
    bumpUpdatedAt(counter: (typeof self.counters)[number]) {
      counter.updatedAt = Date.now();
    },
    phaseRowCap(counter: (typeof self.counters)[number]): number | null {
      if (counter.kind !== 'plan' || counter.planSource == null) {
        return null;
      }
      return getPhaseRowLimit(counter.planSource, counter.phaseIndex);
    },
    async persistState() {
      try {
        await AsyncStorage.setItem(
          ROW_COUNTERS_KEY,
          JSON.stringify({ counters: getSnapshot(self.counters) }),
        );
      } catch (error) {
        console.error('Failed to save row counter state:', error);
      }
    },
    setPersistedCounters(
      snapshots: Array<{
        id: string;
        name: string;
        count?: number;
        target?: number | null;
        note?: string;
        createdAt: number;
        updatedAt: number;
        kind?: 'simple' | 'plan' | 'shape' | 'steps';
        planSource?: KnitPlanSource | null;
        shapeSource?: ShapePlanSource | null;
        stepsSource?: StepsPlanSource | null;
        sleeveSource?: SleevePlanSource | null;
        projectId?: string | null;
        phaseIndex?: number;
      }>,
    ) {
      const valid: typeof snapshots = [];
      for (const snap of snapshots) {
        try {
          RowCounter.create(snap);
          valid.push(snap);
        } catch {
          // drop entries that fail the model shape
        }
      }
      self.counters.replace(valid as Parameters<typeof self.counters.replace>[0]);
    },
    applyLoadedPersistence(raw: string | null) {
      if (!raw) {
        return;
      }
      try {
        const parsed = JSON.parse(raw) as { counters?: unknown };
        const list = Array.isArray(parsed?.counters) ? parsed.counters : [];
        this.setPersistedCounters(
          list as Parameters<typeof this.setPersistedCounters>[0],
        );
      } catch (error) {
        console.error('Failed to load row counter state:', error);
        self.counters.replace([]);
      }
    },
    async loadPersistedState() {
      try {
        const raw = await AsyncStorage.getItem(ROW_COUNTERS_KEY);
        this.applyLoadedPersistence(raw);
      } catch (error) {
        console.error('Failed to load row counter state:', error);
      }
    },
    addCounter(name: string, target?: number | null): string {
      const now = Date.now();
      const normalizedTarget =
        target !== undefined && isValidTarget(target) ? target : null;
      const id = newCounterId();
      self.counters.push({
        id,
        name,
        count: 0,
        target: normalizedTarget,
        note: '',
        createdAt: now,
        updatedAt: now,
      });
      void this.persistState();
      return id;
    },
    startPlanCounter(p: {
      name: string;
      projectId: string | null;
      source: KnitPlanSource;
    }): string {
      if (p.projectId != null) {
        const existing = self.findPlanCounterByProject(p.projectId);
        if (existing) {
          return existing.id;
        }
      }
      const now = Date.now();
      const id = newCounterId();
      self.counters.push({
        id,
        name: p.name,
        count: 0,
        target: null,
        note: '',
        createdAt: now,
        updatedAt: now,
        kind: 'plan',
        planSource: p.source,
        projectId: p.projectId,
        phaseIndex: 0,
      });
      void this.persistState();
      return id;
    },
    /** Starts a counter that follows a back/sleeve trapezoid drawing; null if the drawing is invalid. */
    startShapeCounter(name: string, source: ShapePlanSource): string | null {
      const result = buildShapePlan(source);
      if (!result.ok) {
        return null;
      }
      const now = Date.now();
      const id = newCounterId();
      self.counters.push({
        id,
        name,
        count: 0,
        target: result.plan.rows,
        note: '',
        createdAt: now,
        updatedAt: now,
        kind: 'shape',
        shapeSource: source,
      });
      void this.persistState();
      return id;
    },
    /** Replaces the drawing of a shape counter, keeping the row in range. */
    setShapeSource(id: string, source: ShapePlanSource): boolean {
      const counter = self.counters.find((c) => c.id === id);
      const result = buildShapePlan(source);
      if (!counter || counter.kind !== 'shape' || !result.ok) {
        return false;
      }
      counter.shapeSource = source;
      counter.target = result.plan.rows;
      counter.count = Math.min(counter.count, result.plan.rows);
      this.bumpUpdatedAt(counter);
      void this.persistState();
      return true;
    },
    /** Starts a counter that follows pattern stages; null if the stages are invalid. */
    startStepsCounter(
      name: string,
      source: StepsPlanSource,
      sleeveSource: SleevePlanSource | null = null,
    ): string | null {
      const result = buildStepsPlan(source);
      if (!result.ok) {
        return null;
      }
      const now = Date.now();
      const id = newCounterId();
      self.counters.push({
        id,
        name,
        count: 0,
        target: result.plan.rows,
        note: '',
        createdAt: now,
        updatedAt: now,
        kind: 'steps',
        stepsSource: source,
        sleeveSource,
      });
      void this.persistState();
      return id;
    },
    /** Replaces the stages of a steps counter, keeping the row in range. */
    setStepsSource(
      id: string,
      source: StepsPlanSource,
      sleeveSource: SleevePlanSource | null = null,
    ): boolean {
      const counter = self.counters.find((c) => c.id === id);
      const result = buildStepsPlan(source);
      if (!counter || counter.kind !== 'steps' || !result.ok) {
        return false;
      }
      counter.stepsSource = source;
      counter.sleeveSource = sleeveSource;
      counter.target = result.plan.rows;
      counter.count = Math.min(counter.count, result.plan.rows);
      this.bumpUpdatedAt(counter);
      void this.persistState();
      return true;
    },
    increment(id: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter) {
        return;
      }
      if (
        (counter.kind === 'shape' || counter.kind === 'steps') &&
        counter.target != null &&
        counter.count >= counter.target
      ) {
        return;
      }
      if (counter.kind === 'plan') {
        const cap = this.phaseRowCap(counter);
        if (cap === 0) {
          return;
        }
        if (cap != null && cap > 0 && counter.count >= cap) {
          return;
        }
      }
      counter.count += 1;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    decrement(id: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter) {
        return;
      }
      if (counter.count > 0) {
        counter.count -= 1;
      }
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    resetCount(id: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter) {
        return;
      }
      counter.count = 0;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    nextPhase(id: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter || counter.kind !== 'plan' || counter.planSource == null) {
        return;
      }
      const plan = buildKnitPlan(counter.planSource);
      const nextIndex = Math.min(counter.phaseIndex + 1, plan.phases.length - 1);
      counter.phaseIndex = nextIndex;
      counter.count = 0;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    prevPhase(id: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter || counter.kind !== 'plan' || counter.planSource == null) {
        return;
      }
      const plan = buildKnitPlan(counter.planSource);
      const prevIndex = Math.max(counter.phaseIndex - 1, 0);
      counter.phaseIndex = prevIndex;
      const phaseRows = plan.phases[prevIndex]?.rows;
      counter.count = phaseRows ?? 0;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    rename(id: string, name: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter) {
        return;
      }
      counter.name = name;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    setTarget(id: string, target: number | null) {
      if (!isValidTarget(target)) {
        return;
      }
      const counter = self.counters.find((c) => c.id === id);
      if (!counter || counter.kind !== 'simple') {
        return;
      }
      counter.target = target;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    setNote(id: string, note: string) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter) {
        return;
      }
      counter.note = note;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    /** Replaces the plan snapshot with a fresh calculation, keeping the position in range. */
    setPlanSource(id: string, source: KnitPlanSource) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter || counter.kind !== 'plan') {
        return;
      }
      counter.planSource = source;
      const plan = buildKnitPlan(source);
      counter.phaseIndex = Math.min(counter.phaseIndex, plan.phases.length - 1);
      const rows = plan.phases[counter.phaseIndex]?.rows;
      if (rows != null && counter.count > rows) {
        counter.count = rows;
      }
      void this.persistState();
    },
    /** Moves a plan counter to a phase and row (e.g. a stop saved on a chart). */
    setPlanPosition(id: string, phaseIndex: number, count: number) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter || counter.kind !== 'plan' || counter.planSource == null) {
        return;
      }
      const plan = buildKnitPlan(counter.planSource);
      const index = Math.min(Math.max(phaseIndex, 0), plan.phases.length - 1);
      const rows = plan.phases[index]?.rows;
      const safe = Math.max(0, Math.floor(count));
      counter.phaseIndex = index;
      counter.count = rows != null ? Math.min(safe, rows) : safe;
      this.bumpUpdatedAt(counter);
      void this.persistState();
    },
    setSyncedStopKey(id: string, key: string | null) {
      const counter = self.counters.find((c) => c.id === id);
      if (!counter || counter.syncedStopKey === key) {
        return;
      }
      counter.syncedStopKey = key;
      void this.persistState();
    },
    removeCounter(id: string) {
      const idx = self.counters.findIndex((c) => c.id === id);
      if (idx === -1) {
        return;
      }
      self.counters.splice(idx, 1);
      void this.persistState();
    },
  }));

const rowCounterState = RowCounterState.create({ counters: [] });
export default rowCounterState;

export type { KnitPlanPhaseId };
