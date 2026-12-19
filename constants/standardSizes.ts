/**
 * Typical body measurements (cm) for the measurement wizard's "pick a size" sheet.
 * Chest follows the Craft Yarn Council body charts (mid-range of each size); head and
 * neck are typical values for that size, neck taken at its base like the sample preset
 * (`SAMPLE_MEASUREMENTS`, women's M). The user can change every value afterwards.
 */
export type StandardSizeGroup = 'kids' | 'women' | 'men';

export type StandardSize = {
  /** Stable id for analytics, e.g. `women-m`, `kids-6`. */
  id: string;
  group: StandardSizeGroup;
  /** Button text: an age for kids, a letter size for adults. */
  label: string;
  headCircumference: string;
  neckCircumference: string;
  chestCircumference: string;
};

type Row = [label: string, head: number, neck: number, chest: number];

const KIDS: Row[] = [
  ['2', 49, 26, 53],
  ['4', 51, 27, 58],
  ['6', 52, 28, 63],
  ['8', 53, 29, 67],
  ['10', 54, 30, 71],
  ['12', 55, 32, 76],
  ['14', 56, 33, 80],
];

const WOMEN: Row[] = [
  ['XS', 56, 33, 76],
  ['S', 57, 35, 84],
  ['M', 58, 36, 92],
  ['L', 58, 38, 104],
  ['XL', 59, 40, 114],
  ['2XL', 59, 42, 124],
];

const MEN: Row[] = [
  ['S', 58, 39, 89],
  ['M', 59, 41, 99],
  ['L', 60, 43, 109],
  ['XL', 61, 45, 119],
  ['2XL', 62, 47, 129],
];

function toSizes(group: StandardSizeGroup, rows: Row[]): StandardSize[] {
  return rows.map(([label, head, neck, chest]) => ({
    id: `${group}-${label.toLowerCase()}`,
    group,
    label,
    headCircumference: String(head),
    neckCircumference: String(neck),
    chestCircumference: String(chest),
  }));
}

export const STANDARD_SIZE_GROUPS: { group: StandardSizeGroup; sizes: StandardSize[] }[] = [
  { group: 'kids', sizes: toSizes('kids', KIDS) },
  { group: 'women', sizes: toSizes('women', WOMEN) },
  { group: 'men', sizes: toSizes('men', MEN) },
];

export const STANDARD_SIZES: StandardSize[] = STANDARD_SIZE_GROUPS.flatMap((g) => g.sizes);
