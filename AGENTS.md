# Knite (Raglan Planner) — agent guide

Expo React Native app: raglan sweater measurements → step-by-step result → chart screens. React Navigation stacks in `navigation/` (**not** Expo Router).

Find files through the docs, not by browsing: `docs/TASK_ROUTER.md` (task → files), `docs/HOTSPOTS.md` (line-level edit map), `docs/SYMBOLS.md` (grep index), `docs/ARCHITECTURE.md` (flow), `docs/RAGLAN_GLOSSARY.md` (legacy field names: **grep it, never read `introState.ts` to guess a field**).

## Quick map

| Area | Path |
|------|------|
| Navigators | `navigation/*.tsx` (App → Onboarding or Main tabs → StylesNavigator → Input / Result / Raglan; Counter tab → CountersNavigator) |
| Screens | `screens/styles/` (main screen `styles.tsx` = route `StylesHome`: planner + "continue knitting", `MyProjects.tsx` with each sweater's plan counter, input wizard, `input/result/`, `raglan/` charts), `screens/onboarding/` (Language → Measurement → Intro slides), `screens/counter/` (row counter: Counter tab = `CountersNavigator` with `Counters` (standalone counters only) / `Counter` / `ShapeCounterInput` + `ShapeCounterChart` (raglan counter by trapezoid drawing, math in `utils/shapePlan.ts`) / `StepsCounterInput` (counter from pattern stages "X sts every Y rows Z times", math in `utils/stepsPlan.ts`) / `SleeveCounterInput` (sleeve with decreases from sizes, `utils/sleevePlan.ts` turns them into steps stages) + `StepsCounterChart` (their stitch chart, `utils/stepsChart.ts`); a sweater's plan counter opens as `Counter` in StylesNavigator) |
| State | `state/introState.ts` (MST, persisted), `state/onboardingState.ts` (language, units), `state/rowCounterState.ts` (row counters), typed access `state/raglanSelectors.ts` |
| Raglan math | `utils/raglan/` (shared with Supabase edge `calculate-raglan`; device calls it via `utils/calculateRaglanCoreRemote.ts`); UI row helpers `screens/styles/input/result/helpers.ts` |
| i18n | `utils/i18n/strings/` — edit only through `yarn i18n get|add|set` |
| Store listings | `tools/store/` — Python CLI for App Store Connect (`asm.py`) and Google Play (`play.py`); see its `README.md`. Keys in `~/bare/.secrets/store/` (shared, outside the repo) |

## Style variants `regular` / `v-neck` / `round-neck`

`RaglanStyleId` (`constants/samplePresets.ts`), stored on `introState.style`. `round-neck` (scoop neck) reuses every v-neck screen and `*V` field: branch on `usesVNeckLayout(style)` / `raglanLayoutStyle(style)`, never `style === 'v-neck'`. It differs in two places: `resultStringV` (neck-edge increases per row pair) is curved by `utils/neckIncreases.ts` (quarter ellipse; `parabolaCurve` is the alternative), applied on device in `syncRaglanFromSupabase` (the edge function stays even); and the neckband is knit straight (`hasStraightNeckband(style)`: no front corner increases, front = `SVfront` every row) in `Step1RibbingV`, the ribbing chart (`straight` in `ribbingVCollarGrid.ts`; the front band is drawn as blocks along the neck curve, one per run of equal increases in `resultStringV`, with gaps like the other chart blocks, in `ribbingVParts/roundNeckband.ts`) and the knit plan (`KnitPlanSource.straightNeckband`). Facades pick the implementation: `input/result/result.tsx` → `RegularResult` | `VNeckResult`; `raglan/{ribbing,front,back,sleeve}.tsx` → `*O.tsx` | `*V.tsx`. Big screens keep their pieces in a sibling `<name>Parts/` folder: open the piece you need, not the whole set. Twins (`Sgor` / `SgorV`, …) are listed in `RAGLAN_VARIANT_FIELDS`; shared logic changes in both variants.

## Invariants (never change without a migration)

- **AsyncStorage keys:** `introState`, `introSavedProjects`, `onboardingState`, `rowCounters` (standalone row counter, `state/rowCounterState.ts`), `analyticsOptOut` (our own devices, hold the Settings title; `utils/analyticsOptOut.ts`, dev builds never send analytics). `introState` fields = `INTRO_STATE_PERSISTED_KEYS` (`state/introStatePersistedKeys.ts`); renames go through `state/introStateMigration.ts`.
- **Paired fields** change together (`RAGLAN_VARIANT_FIELDS`).
- **Raglan math contract:** `RaglanOutput` (`utils/raglan/types.ts`) and `utils/raglan/__tests__/goldenSample.json` change only on purpose, with the edge function redeployed.
- **Style ids** `'regular' | 'v-neck' | 'round-neck'` are persisted in saved projects. Knit-plan sources (`rowCounters`) store the layout (`'regular' | 'v-neck'`), not the style id, plus optional `straightNeckband` for `round-neck`.
- **New i18n keys:** every locale in `SUPPORTED_LANGUAGES`; at least real `en` + `ru` (the script copies `en` into the rest).

## Checks (before you say "done")

- `yarn verify` (types ratchet, ESLint, Jest, ~20 s) must be green; after calculation changes also `yarn test:raglan`; after nav/state/calc changes see `docs/TEST_PLAN.md`.
- Fast loop: `yarn typecheck [paths]` (`--known` shows frozen errors), `npx eslint <files>`, `npx jest <path>`. Never raw `npx tsc` (~475 baseline errors).
- Old errors are frozen in `tsc-baseline.json` / `eslint-suppressions.json`; after fixing some run `yarn typecheck:update` / `yarn lint:prune`. Never edit them by hand.
- No `any`, `@ts-ignore`, `eslint-disable` to get green. Keep ESLint slim (no Expo preset). AsyncStorage is mocked in `jest.setup.js`.

## Reading budget

- Folder rules load on their own (nested `CLAUDE.md` imports the matching `.cursor/rules/*.mdc`; edit the `.mdc`).
- Heavy paths are blocked in `.claude/settings.json`. Root leftovers `calculateIncreaseRows .js`, `calculateIncreaseRows.obf.js`, `ScV.jpg`, `unnamed.png` are unused.
- Files still over ~400 lines: open by section (grep, then `sed -n`): `state/introState.ts`, `screens/styles/input/result/RegularResultSummary.tsx`, `utils/i18n/strings/**` (use `yarn i18n` instead).
- Without an explicit request: no edits to `ios/`, `android/`, EAS config, bulk `assets/`; no merging `*O`/`*V` screens or collapsing `introState` fields.

## Keeping the map current

A change to invariants, navigation, persisted state or file layout updates this file, the matching `.cursor/rules/*.mdc` and `docs/TASK_ROUTER.md` / `docs/HOTSPOTS.md` in the same change. Docs in English; delete stale docs.

## Commands

`yarn start` · `yarn ios` / `yarn android` · `yarn verify` · `yarn typecheck [paths]` · `yarn test` · `yarn test:raglan` · `yarn lint` · `yarn i18n get|add|set`
