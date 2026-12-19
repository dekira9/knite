jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { applySnapshot } from 'mobx-state-tree';
import introState from '@/state/introState';
import { SAMPLE_MEASUREMENTS } from '@/constants/samplePresets';
import { STANDARD_SIZE_GROUPS, STANDARD_SIZES } from '@/constants/standardSizes';

function size(id: string) {
  const found = STANDARD_SIZES.find((s) => s.id === id);
  if (!found) throw new Error(`no size ${id}`);
  return found;
}

describe('standard sizes', () => {
  it('has unique ids and growing chest within each group', () => {
    const ids = STANDARD_SIZES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { sizes } of STANDARD_SIZE_GROUPS) {
      const chests = sizes.map((s) => Number(s.chestCircumference));
      expect(chests).toEqual([...chests].sort((a, b) => a - b));
      for (const s of sizes) {
        expect(Number(s.neckCircumference)).toBeLessThan(Number(s.headCircumference));
        expect(Number(s.headCircumference)).toBeLessThan(Number(s.chestCircumference));
      }
    }
  });

  it("women's M matches the sample preset", () => {
    const m = size('women-m');
    expect(m.headCircumference).toBe(SAMPLE_MEASUREMENTS.headCircumference);
    expect(m.neckCircumference).toBe(SAMPLE_MEASUREMENTS.neckCircumference);
    expect(m.chestCircumference).toBe(SAMPLE_MEASUREMENTS.chestCircumference);
  });
});

describe('introState.applyStandardSize', () => {
  beforeEach(() => {
    applySnapshot(introState, { savedProjects: [], activeProjectId: null });
    introState.createCustomProject('regular');
    introState.setGarmentFitFor('women');
  });

  it('fills head, neck and chest and syncs the active project', () => {
    introState.applyStandardSize(size('men-l'));

    expect(introState.headCircumference).toBe('60');
    expect(introState.neckCircumference).toBe('43');
    expect(introState.chestCircumference).toBe('109');
    expect(introState.garmentFitFor).toBe('men');

    const project = introState.savedProjects.find((p) => p.id === introState.activeProjectId);
    expect(project?.state.chestCircumference).toBe('109');
  });

  it('keeps who the garment is for when a kids size is picked', () => {
    introState.setGarmentFitFor('men');
    introState.applyStandardSize(size('kids-6'));

    expect(introState.chestCircumference).toBe('63');
    expect(introState.garmentFitFor).toBe('men');
  });
});
