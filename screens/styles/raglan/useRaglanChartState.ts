import { useState } from 'react';
import introState from '@/state/introState';
import { usesVNeckLayout } from '@/constants/samplePresets';
import { pickIncreaseType } from '@/utils/knitPlan';
import type { RaglanChartId } from './chartIds';

export function useRaglanChartState(
  chartId: RaglanChartId,
  nhFront: number,
  usedIncreaseTypes: string[] | undefined,
) {
  const [selectedIncreaseType, setSelectedIncreaseTypeLocal] = useState(() =>
    pickIncreaseType(
      usedIncreaseTypes,
      usesVNeckLayout(introState.style)
        ? introState.selectedIncreaseTypeV
        : introState.selectedIncreaseType,
    ),
  );
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  const highlightedRow = introState.getChartHighlightedRow(chartId, nhFront);
  const currentIndex = usedIncreaseTypes ? usedIncreaseTypes.indexOf(selectedIncreaseType) : -1;

  const highlightNextRow = () => {
    introState.setChartHighlightedRow(chartId, (highlightedRow + 1) % nhFront);
  };

  const highlightPreviousRow = () => {
    introState.setChartHighlightedRow(chartId, (highlightedRow - 1 + nhFront) % nhFront);
  };

  /** Local pick + shared choice: other charts and the knit-by-plan counter follow it. */
  const setSelectedIncreaseType = (type: string) => {
    setSelectedIncreaseTypeLocal(type);
    if (type) {
      introState.setSelectedIncreaseType(type);
    }
  };

  const handleIncreaseTypePress = (type: string) => {
    setSelectedIncreaseType(type);
    if (selectedIncreaseType === type) {
      setIsDetailsExpanded(!isDetailsExpanded);
    } else {
      setIsDetailsExpanded(false);
    }
  };

  return {
    highlightedRow,
    selectedIncreaseType,
    isDetailsExpanded,
    currentIndex,
    highlightNextRow,
    highlightPreviousRow,
    handleIncreaseTypePress,
    setSelectedIncreaseType,
    setIsDetailsExpanded,
  };
}
