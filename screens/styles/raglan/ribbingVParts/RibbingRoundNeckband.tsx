// Round-neck front neckband for the ribbing chart: pieces along the neck curve (see roundNeckband.ts).
import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import {
  buildRoundNeckband,
  type NeckbandCell,
  type Point,
  type RoundNeckbandInput,
} from './roundNeckband';

/** Geometry in the parent's coordinates (origin = cast-on corner of the left raglan line). */
type Props = RoundNeckbandInput & { highlightedRow: number };

const CELL_FILL = 'yellow';
const CAST_ON_FILL = '#C6C6C6';
const HIGHLIGHT_FILL = 'red';

function cellsPath(cells: NeckbandCell[]): string {
  const f = (p: Point) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  return cells
    .map(({ outline }) => `M${outline.map(f).join('L')}Z`)
    .join('');
}

export function RibbingRoundNeckband({ highlightedRow, ...input }: Props) {
  const { increases, start, centreX, raglanAcross, raglanGap, rows, rowHeight, stitchWidth } = input;
  const geometry = useMemo(
    () =>
      buildRoundNeckband({
        increases,
        start,
        centreX,
        raglanAcross,
        raglanGap,
        rows,
        rowHeight,
        stitchWidth,
      }),
    // Points are rebuilt on every render: depend on their numbers.
    [increases, start.x, start.y, centreX, raglanAcross?.x, raglanAcross?.y, raglanGap, rows, rowHeight, stitchWidth],
  );

  const staticPaths = useMemo(
    () => ({
      body: cellsPath(geometry.cells.filter((cell) => cell.row >= 0)),
      castOn: cellsPath(geometry.cells.filter((cell) => cell.row === -1)),
      separators: geometry.separators
        .map(([a, b]) => `M${a.x.toFixed(2)},${a.y.toFixed(2)}L${b.x.toFixed(2)},${b.y.toFixed(2)}`)
        .join(''),
    }),
    [geometry],
  );

  const highlightPath = useMemo(
    () => cellsPath(geometry.cells.filter((cell) => cell.row === highlightedRow)),
    [geometry, highlightedRow],
  );

  if (geometry.cells.length === 0) {
    return null;
  }

  const pad = 6;
  const { minX, minY, maxX, maxY } = geometry.bounds;
  const width = maxX - minX + 2 * pad;
  const height = maxY - minY + 2 * pad;

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: minX - pad, top: minY - pad, width, height }}
    >
      <Svg width={width} height={height}>
        <G transform={`translate(${pad - minX}, ${pad - minY})`}>
          <Path d={staticPaths.body} fill={CELL_FILL} stroke="black" strokeWidth={0.5} />
          <Path d={staticPaths.castOn} fill={CAST_ON_FILL} stroke="black" strokeWidth={0.5} />
          {highlightPath ? (
            <Path d={highlightPath} fill={HIGHLIGHT_FILL} stroke="black" strokeWidth={0.5} />
          ) : null}
          <Path d={staticPaths.separators} stroke="black" strokeWidth={1.5} />
          {geometry.labels.map((label, i) => (
            <SvgText
              key={i}
              x={label.at.x}
              y={label.at.y + 3}
              fontSize={8}
              fill="#666"
              textAnchor="middle"
            >
              {label.stitches}
            </SvgText>
          ))}
        </G>
      </Svg>
    </View>
  );
}
