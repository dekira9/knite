import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Line, Polygon, Text as SvgText } from 'react-native-svg';
import i18n from '@/utils/translations';
import { Colors } from '@/constants/Colors';

const STROKE = '#6B7280';
const LABEL = Colors.light.tint;

/** The two trapezoids of the drawing with their size letters (a, n, L, h, b, m). */
export function ShapeDiagram() {
  return (
    <View style={styles.row}>
      <View style={styles.cell}>
        <Text style={styles.caption}>{i18n.t('shapeCounterBackSection')}</Text>
        <Svg width={150} height={110} viewBox="0 0 150 110">
          <Polygon
            points="45,15 105,15 140,90 10,90"
            fill="#F3F4F6"
            stroke={STROKE}
            strokeWidth={1.5}
          />
          <Line x1={45} y1={15} x2={45} y2={90} stroke={STROKE} strokeDasharray="3,3" />
          <SvgText x={75} y={11} fill={LABEL} fontSize={13} fontWeight="bold" textAnchor="middle">a</SvgText>
          <SvgText x={75} y={106} fill={LABEL} fontSize={13} fontWeight="bold" textAnchor="middle">n</SvgText>
          <SvgText x={18} y={50} fill={LABEL} fontSize={13} fontWeight="bold" textAnchor="middle">L</SvgText>
          <SvgText x={52} y={58} fill={STROKE} fontSize={12} textAnchor="middle">h</SvgText>
        </Svg>
      </View>
      <View style={styles.cell}>
        <Text style={styles.caption}>{i18n.t('shapeCounterSleeveSection')}</Text>
        <Svg width={150} height={110} viewBox="0 0 150 110">
          <Polygon
            points="62,15 88,15 135,90 15,90"
            fill="#F3F4F6"
            stroke={STROKE}
            strokeWidth={1.5}
          />
          <SvgText x={75} y={11} fill={LABEL} fontSize={13} fontWeight="bold" textAnchor="middle">b</SvgText>
          <SvgText x={75} y={106} fill={LABEL} fontSize={13} fontWeight="bold" textAnchor="middle">m</SvgText>
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  cell: {
    alignItems: 'center',
  },
  caption: {
    fontSize: 13,
    color: '#555',
    marginBottom: 4,
  },
});
