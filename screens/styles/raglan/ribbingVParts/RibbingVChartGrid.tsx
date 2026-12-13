// Horizontal scroll layout: rotated sleeves, raglan lines, and collar row arrays.
import React from 'react';
import { View, ScrollView } from 'react-native';
import type { ViewStyle } from 'react-native';
import { Hc, Lc } from './calc';
import type { RibbingVCollarIncreaseInput } from './calc';
import { RibbingVStitchGrid } from './RibbingVStitchGrid';
import { RibbingVCollarRows } from './RibbingVCollarRows';
import { RibbingVCollarRowsRight } from './RibbingVCollarRowsRight';
import { RibbingRoundNeckband } from './RibbingRoundNeckband';
import { ribbingVStyles as styles } from './styles';

type RibbingVChartGridProps = {
  NRrezV: number;
  SaV: number;
  KV: number;
  SFrontV: number;
  SpribVcorn: number;
  highlightedRow: number;
  collarIncreaseInput: RibbingVCollarIncreaseInput;
  angleInRadians: number;
  angleInDegrees: number;
  leftSleeveTransform: ViewStyle['transform'];
  rightSleeveTransform: ViewStyle['transform'];
  line3Transform: ViewStyle['transform'];
  line4Transform: ViewStyle['transform'];
  /** Round neck: stitches per front curve section (raglan → centre); the band follows the curve. */
  roundNeckIncreases?: number[] | null;
};

export function RibbingVChartGrid({
  NRrezV,
  SaV,
  KV,
  SFrontV,
  SpribVcorn,
  highlightedRow,
  collarIncreaseInput,
  angleInRadians,
  angleInDegrees,
  leftSleeveTransform,
  rightSleeveTransform,
  line3Transform,
  line4Transform,
  roundNeckIncreases,
}: RibbingVChartGridProps) {
  const bandHeight = (NRrezV + 1) * Hc;
  const frontHalfWidth = (SFrontV / 2) * Lc;
  const roundNeckband =
    roundNeckIncreases && roundNeckIncreases.length > 0 ? roundNeckIncreases : null;
  // Round neck, in the coordinates of the slot after the left raglan line: (0, 0) is that line's
  // cast-on corner (it is rotated about it); the band's first cast-on corner sits on x = 0 below it.
  const sinA = Math.sin((angleInDegrees * Math.PI) / 180);
  const cosA = Math.cos((angleInDegrees * Math.PI) / 180);
  const roundNeckbandFrame = {
    start: { x: -bandHeight * sinA, y: bandHeight * cosA },
    edgeX: 0,
    centreX: frontHalfWidth,
    raglanAcross: { x: sinA, y: -cosA },
    raglanGap: Math.max(4, Lc / 2),
  };
  const stitchGridProps = {
    numRows: NRrezV,
    highlightedRow,
    collarIncreaseInput,
  };

  return (
    <View style={[styles.contentContainer, { paddingTop: 20 }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        contentContainerStyle={styles.horizontalScrollContent}
      >
        <View style={styles.grid}>
          <View style={[styles.horContainerTop, { marginLeft: SaV * Lc }]}>
            <View style={[styles.rotatedLine3, { transform: line3Transform }]}>
              <RibbingVStitchGrid numCols={KV} {...stitchGridProps} />
            </View>
            <View style={[styles.Back, { marginTop: 0 }]}>
              <RibbingVStitchGrid numCols={SFrontV} {...stitchGridProps} />
            </View>
            <View style={[styles.rotatedLine4, { transform: line4Transform }]}>
              <RibbingVStitchGrid numCols={KV} {...stitchGridProps} />
            </View>
          </View>
          <View
            style={[
              styles.horContainer,
              { marginTop: SaV * Lc + 2 * KV * Lc * Math.sin(angleInRadians) },
              { width: (SaV + KV + SFrontV / 2) * Lc },
            ]}
          >
            <View style={[styles.rotatedLeftSleeve, { transform: leftSleeveTransform }]}>
              <RibbingVStitchGrid numCols={SaV} {...stitchGridProps} />
            </View>
            <View
              style={[styles.rotatedLine1, { transform: [{ rotate: `${angleInDegrees}deg` }] }]}
            >
              <RibbingVStitchGrid numCols={KV} {...stitchGridProps} />
            </View>
            {roundNeckband ? (
              // Both front halves in one drawing.
              <View style={{ height: bandHeight, width: 0 }}>
                <RibbingRoundNeckband
                  {...roundNeckbandFrame}
                  increases={roundNeckband}
                  rows={NRrezV}
                  rowHeight={Hc}
                  stitchWidth={Lc}
                  highlightedRow={highlightedRow}
                />
              </View>
            ) : (
              <View
                style={[
                  styles.arrayContainer,
                  {
                    height: bandHeight,
                    transform: [{ rotate: `${angleInDegrees}deg` }],
                  },
                ]}
              >
                <RibbingVCollarRows
                  nrRezV={NRrezV}
                  spribVcorn={SpribVcorn}
                  sv={collarIncreaseInput.sv}
                  highlightedRow={highlightedRow}
                  collarIncreaseInput={collarIncreaseInput}
                />
              </View>
            )}
          </View>
          <View
            style={[
              styles.horContainerRight,
              {
                marginLeft: (SaV + KV + SFrontV / 2) * Lc,
                marginTop: -(NRrezV + 1) * Hc - 2,
                width: (SFrontV / 2) * Lc,
              },
            ]}
          >
            <View style={styles.relativeContainer}>
              {roundNeckband ? null : (
                <View
                  style={[
                    styles.arrayContainerRight,
                    {
                      height: (NRrezV + 1) * Hc,
                      transform: [{ rotate: `${360 - angleInDegrees}deg` }],
                      translateY: -10,
                    },
                  ]}
                >
                  <RibbingVCollarRowsRight
                    nrRezV={NRrezV}
                    spribVcorn={SpribVcorn}
                    sv={collarIncreaseInput.sv}
                    highlightedRow={highlightedRow}
                    collarIncreaseInput={collarIncreaseInput}
                  />
                </View>
              )}
            </View>
            <View
              style={[styles.rotatedLine2, { transform: [{ rotate: `-${angleInDegrees}deg` }] }]}
            >
              <RibbingVStitchGrid numCols={KV} {...stitchGridProps} />
            </View>
            <View style={[styles.rotatedRightSleeve, { transform: rightSleeveTransform }]}>
              <RibbingVStitchGrid numCols={SaV} {...stitchGridProps} />
            </View>
          </View>

          <View
            style={[
              styles.horContainer,
              { marginTop: SaV * Lc + 2 * KV * Lc * Math.sin(angleInRadians) },
              { height: (SaV + KV + SFrontV / 2) * Lc },
            ]}
          />
        </View>
      </ScrollView>
    </View>
  );
}
