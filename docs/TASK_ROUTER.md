# Task router (agent quick lookup)

Grep the symbol or key first. Open **only** the files listed for your task.

## Calculations & types

| Task | Files |
|------|-------|
| Full raglan output formula | `utils/raglan/calculateRaglanCore.ts` → submodules in `utils/raglan/` |
| Input/output types | `utils/raglan/types.ts` |
| Field meaning (Sgor, Sfx, …) | `docs/RAGLAN_GLOSSARY.md` |
| Typed introState raglan fields | `state/raglanSelectors.ts` — `pickRaglanVariant`, `RAGLAN_VARIANT_FIELDS` |
| Persistence rename (future) | `state/introStateMigration.ts` |
| Remote sync to device | `utils/calculateRaglanCoreRemote.ts`, `state/introState.ts` → `syncRaglanFromSupabase` |
| Golden regression | `utils/raglan/__tests__/goldenSample.json`, `yarn test:raglan` |

## Raglan increase rows (result steps)

| Symbol | File |
|--------|------|
| `calculateIncreaseRows1x2_1x4` … `1x4_1x3` | `screens/styles/input/result/increaseRowsRegular.ts` |
| `calculateIncreaseRows*V` | `screens/styles/input/result/increaseRowsVNeck.ts` |
| `calculateVNeckIncreases01` … `22` | `screens/styles/input/result/vNeckCornerIncreases.ts` |
| Barrel re-exports | `screens/styles/input/result/helpers.ts` |
| Round (scoop) neck: curved neck-edge increases | `utils/neckIncreases.ts` (applied in `introState.syncRaglanFromSupabase`) |
| Style id → layout / label | `constants/samplePresets.ts` (`usesVNeckLayout`, `raglanLayoutStyle`), `utils/raglanStyleLabel.ts` |

## Raglan chart screens (back / front / sleeve)

| Task | Files |
|------|-------|
| Increase type switch, row strings, side cell count | `screens/styles/raglan/increaseRowSelection.ts` |
| Left/right/body grid JSX (regular) | `screens/styles/raglan/increaseArrayRenderers.tsx` |
| V-neck front shaping grid | `screens/styles/raglan/vNeckFrontGridParts/` |
| Chart row highlight / type picker state | `screens/styles/raglan/useRaglanChartState.ts` |
| Routing regular vs v-neck | Facades: `screens/styles/raglan/{ribbing,back,front,sleeve}.tsx` |
| Layout-only per piece | `*O.tsx` (regular) or `*V.tsx` (v-neck) |

## V-neck collar chart (ribbing)

| Task | Files |
|------|-------|
| Cell counts per row, increase dispatch | `screens/styles/raglan/ribbingVCollarGrid.ts` |
| Layout, transforms, JSX | `screens/styles/raglan/ribbingVParts/` (entry `ribbingV.tsx`; map in `docs/HOTSPOTS.md`) |

## Result wizard

| Task | Files |
|------|-------|
| Style routing | `screens/styles/input/result/result.tsx` |
| Regular orchestrator | `screens/styles/input/result/RegularResult.tsx` (~160 lines) |
| Carousel + scroll handlers | `RegularResultCarousel.tsx`, `useRegularResultScroll.ts` |
| Final summary card | `RegularResultSummary.tsx` |
| Regular increase precompute | `useRegularIncreasePrecompute.ts` (`computeRegularIncreasePrecompute`) |
| V-neck orchestrator | `screens/styles/input/result/VNeckResult.tsx` (~190 lines) |
| V-neck precompute | `useVNeckIncreasePrecompute.ts` |
| V-neck carousel | `VNeckResultCarousel.tsx` |
| Step UI (regular) | `Step1Ribbing.tsx` … `Step4SeparatingSleeves.tsx` |
| Step UI (v-neck) | `Step*V.tsx`, `ResultStepV.tsx`, `FrontV.tsx` — big ones split into `<name>Parts/` (Step3/Step4 parts shared with regular) |

## State & persistence

| Task | Files |
|------|-------|
| Measurement strings, computed fields | `state/introState.ts` — grep `types.model({` |
| "Pick a size" on head / neck / chest steps | table `constants/standardSizes.ts`, sheet `components/StandardSizePicker.tsx`, `introState.applyStandardSize` |
| Persisted AsyncStorage keys | `state/introStatePersistedKeys.ts` |
| Paired regular/V fields | `.cursor/rules/state.mdc`, `docs/RAGLAN_GLOSSARY.md` |
| Set from Supabase | `setRaglanData` (Object.assign) |
| AsyncStorage save/load | `persistState`, `setPersistedState` |
| Chart option-picker styling | `screens/styles/raglan/raglanChartChromeStyles.ts` |
| Onboarding locale/units | `state/onboardingState.ts`; flow Language → Measurement → Intro (what-the-app-does slides, `screens/onboarding/intro.tsx`) in `navigation/OnboardingNavigator.tsx` |
| Main screen (planner + "continue knitting" strip) | `screens/styles/styles.tsx` (route `StylesHome`) |
| Saved sweaters + their plan counters | `screens/styles/MyProjects.tsx`; open/label saved projects: `screens/styles/savedProjectActions.ts`; delete with counter: `deleteProjectWithCounter` in `state/knitPlanProjectSync.ts` |
| Counter tab (standalone counters) | `navigation/CountersNavigator.tsx`, `screens/counter/CountersList.tsx` (`isStandaloneCounter`) |
| Raglan counter by trapezoid drawing (back/front + sleeve) | `utils/shapePlan.ts`, `screens/counter/ShapeCounterInput.tsx`, `screens/counter/counterParts/ShapeCounterBody.tsx`, chart `screens/counter/ShapeCounterChart.tsx`, `state/rowCounterState.ts` (`startShapeCounter`, `setShapeSource`) |
| Counter from pattern stages ("X sts every Y rows Z times") | `utils/stepsPlan.ts`, `screens/counter/StepsCounterInput.tsx`, `screens/counter/counterParts/StepsCounterBody.tsx`, `state/rowCounterState.ts` (`startStepsCounter`, `setStepsSource`, kind `steps`) |
| Sleeve with decreases (underarm to cuff) | `utils/sleevePlan.ts` (builds steps stages), `screens/counter/SleeveCounterInput.tsx`, `screens/counter/counterParts/SleeveDiagram.tsx`, counter field `sleeveSource` in `state/rowCounterState.ts` |
| Chart of a pattern / sleeve counter | `utils/stepsChart.ts` (row widths, shaping marks), `screens/counter/counterParts/StepsSvgChart.tsx`, route `screens/counter/StepsCounterChart.tsx` |
| Row counter (standalone + knit-by-plan) | `state/rowCounterState.ts`, `utils/knitPlan.ts`, `screens/counter/Counter.tsx`, `screens/counter/counterParts/`; plan ↔ chart rows / stop sync: `state/knitPlanProjectSync.ts` |
| Global reset | `state/reset.ts` |

## i18n

| Screen area | `utils/i18n/strings/` file |
|-------------|---------------------------|
| Onboarding, settings | `onboarding.ts` |
| Measurement wizard | `input.ts` |
| Result shared / steps / legend / help | `result/{shared,steps,legend,help}.ts` — see `docs/i18n/RESULT_KEY_INDEX.md` |
| Raglan charts | `charts.ts` |

Workflow: grep key in `translationKeys.ts` → edit one `export const` in the matching sub-file.

## Navigation

| Task | File |
|------|------|
| New input step | `navigation/InputNavigator.tsx` + `components/IntroProgress.tsx` |
| New chart screen | `navigation/RaglanNavigator.tsx` + facade in `screens/styles/raglan/` |

## Store listings (App Store / Google Play)

| Task | Files |
|------|------|
| Keywords, description, name, What's New, URLs, category | `tools/store/asm.py` + `tools/store/metadata/ios_*.json` |
| Play title / short / full description | `tools/store/play.py` + `tools/store/metadata/play_*.json` |
| Keys and setup | `tools/store/README.md`, `tools/store/credentials.py` |
| Why downloads are low, growth plan and its stages | `docs/GROWTH_PLAN.md` |

## Do not open unless asked

- `ios/`, `android/`, bulk `assets/`
- Full `introState.ts` when only changing one action — grep the action name
- Entire `utils/i18n/strings/*.ts` when grep shows the exact `export const`
