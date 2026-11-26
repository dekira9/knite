import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Line, Polygon, Rect } from 'react-native-svg';
import { Colors } from '@/constants/Colors';

const STROKE = '#6B7280';
const STRAIGHT = '#E5E7EB';
const SHAPING = '#F3F4F6';

/**
 * Sleeve seen flat, underarm at the top: a straight band, the narrowing part and
 * a straight band above the cuff (the cuff itself is the tinted strip).
 */
export function SleeveDiagram() {
  return (
    <View style={styles.wrap}>
      <Svg width={200} height={150} viewBox="0 0 200 150">
        <Rect x={20} y={10} width={160} height={18} fill={STRAIGHT} stroke={STROKE} strokeWidth={1.5} />
        <Polygon points="20,28 180,28 135,104 65,104" fill={SHAPING} stroke={STROKE} strokeWidth={1.5} />
        <Rect x={65} y={104} width={70} height={22} fill={STRAIGHT} stroke={STROKE} strokeWidth={1.5} />
        <Rect x={65} y={126} width={70} height={12} fill={Colors.light.tint} opacity={0.35} />
        <Line x1={100} y1={10} x2={100} y2={126} stroke={Colors.light.tint} strokeDasharray="4,3" strokeWidth={1.5} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
});
