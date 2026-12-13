import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect, Text as SvgText } from 'react-native-svg';
import { RaglanZoomableView } from '@/screens/styles/raglan/RaglanZoomableView';
import {
  CHART_AXIS_FILL,
  CHART_AXIS_HIGHLIGHT,
  CHART_HIGHLIGHT_FILL,
  CHART_PALETTE,
  CHART_SYMBOL_FILL,
} from '@/screens/styles/raglan/chartModels/palette';
import { RAGLAN_CELL_SIZE } from '@/screens/styles/raglan/raglanChartGridConstants';
import type { StepsChartModel } from '@/utils/stepsChart';

export const STEPS_DECREASE_FILL = '#FDBA74';
export const STEPS_INCREASE_SYMBOL = '+';
const ROW_AXIS_WIDTH = 24;
const PADDING = 8;
const CELL = RAGLAN_CELL_SIZE;

type Props = {
  model: StepsChartModel;
  /** Plan row (1-based) to highlight; 0 highlights the start row. */
  highlightedRow: number;
};

/** Stitch chart of a steps counter; rows go down from the start row 0. */
export function StepsSvgChart({ model, highlightedRow }: Props) {
  const width = PADDING * 2 + ROW_AXIS_WIDTH + model.maxWidth * CELL;
  const height = PADDING * 2 + model.rows.length * CELL;
  const left = PADDING + ROW_AXIS_WIDTH;

  const staticNodes = useMemo(() => {
    const nodes: React.ReactNode[] = [];
    const grid: string[] = [];

    model.rows.forEach((r) => {
      const y = PADDING + r.row * CELL;
      const x = left + r.offset * CELL;
      if (r.width > 0) {
        nodes.push(
          <Rect
            key={`row-${r.row}`}
            x={x}
            y={y}
            width={r.width * CELL}
            height={CELL}
            fill={r.row === 0 ? CHART_PALETTE.ribbing : CHART_PALETTE.knit}
          />,
        );
        const right = x + r.width * CELL;
        grid.push(`M${x},${y}H${right}V${y + CELL}H${x}Z`);
        for (let c = 1; c < r.width; c++) {
          grid.push(`M${x + c * CELL},${y}V${y + CELL}`);
        }
      }

      if (r.change !== 0) {
        const fill = r.change > 0 ? CHART_PALETTE.increase : STEPS_DECREASE_FILL;
        const marks: Array<{ col: number; symbol: string }> = [];
        for (let i = 0; i < r.leftMarks; i++) {
          marks.push({ col: i, symbol: r.change > 0 ? STEPS_INCREASE_SYMBOL : '\\' });
        }
        for (let i = 0; i < r.rightMarks; i++) {
          marks.push({
            col: r.width - 1 - i,
            symbol: r.change > 0 ? STEPS_INCREASE_SYMBOL : '/',
          });
        }
        marks.forEach(({ col, symbol }) => {
          const cx = x + col * CELL;
          nodes.push(
            <Rect key={`mark-${r.row}-${col}`} x={cx} y={y} width={CELL} height={CELL} fill={fill} />,
            <SvgText
              key={`sym-${r.row}-${col}`}
              x={cx + CELL / 2}
              y={y + CELL * 0.75}
              fontSize={8}
              fontWeight="700"
              fill={CHART_SYMBOL_FILL}
              textAnchor="middle"
            >
              {symbol}
            </SvgText>,
          );
        });
      }

      const labelEvery = model.rows.length > 60 ? 5 : 1;
      if (r.row % labelEvery === 0 || r.row === highlightedRow) {
        const isCurrent = r.row === highlightedRow;
        nodes.push(
          <SvgText
            key={`label-${r.row}`}
            x={left - 4}
            y={y + CELL * 0.72}
            fontSize={7}
            fill={isCurrent ? CHART_AXIS_HIGHLIGHT : CHART_AXIS_FILL}
            fontWeight={isCurrent ? '700' : '500'}
            textAnchor="end"
          >
            {String(r.row)}
          </SvgText>,
        );
      }
    });

    nodes.push(
      <Path key="grid" d={grid.join('')} stroke="#000000" strokeWidth={1} fill="none" />,
    );
    return nodes;
  }, [model, left, highlightedRow]);

  const current = model.rows[highlightedRow];

  return (
    <View style={styles.chartArea}>
      <RaglanZoomableView>
        <Svg width={width} height={height}>
          {staticNodes}
          {current && current.width > 0 ? (
            <Rect
              x={left + current.offset * CELL}
              y={PADDING + current.row * CELL}
              width={current.width * CELL}
              height={CELL}
              fill={CHART_HIGHLIGHT_FILL}
              opacity={0.45}
            />
          ) : null}
        </Svg>
      </RaglanZoomableView>
    </View>
  );
}

const styles = StyleSheet.create({
  chartArea: {
    flex: 1,
    minHeight: 200,
    width: '100%',
  },
});
