import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import CountersListScreen from '@/screens/counter/CountersList';
import CounterScreen from '@/screens/counter/Counter';
import ShapeCounterInputScreen from '@/screens/counter/ShapeCounterInput';
import ShapeCounterChartScreen from '@/screens/counter/ShapeCounterChart';
import StepsCounterInputScreen from '@/screens/counter/StepsCounterInput';
import SleeveCounterInputScreen from '@/screens/counter/SleeveCounterInput';
import StepsCounterChartScreen from '@/screens/counter/StepsCounterChart';

const Stack = createStackNavigator();

/**
 * Counter tab: the knitter's own row counters (`Counters`), one counter (`Counter`)
 * and the trapezoid drawing of a raglan counter (`ShapeCounterInput`) with its chart
 * (`ShapeCounterChart`), the pattern stages of a counter (`StepsCounterInput`) and
 * the sleeve-with-decreases sizes that build such stages (`SleeveCounterInput`), and
 * the stitch chart of such a counter (`StepsCounterChart`).
 */
export default function CountersNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Counters" component={CountersListScreen} />
      <Stack.Screen name="Counter" component={CounterScreen} />
      <Stack.Screen name="ShapeCounterInput" component={ShapeCounterInputScreen} />
      <Stack.Screen name="ShapeCounterChart" component={ShapeCounterChartScreen} />
      <Stack.Screen name="StepsCounterInput" component={StepsCounterInputScreen} />
      <Stack.Screen name="SleeveCounterInput" component={SleeveCounterInputScreen} />
      <Stack.Screen name="StepsCounterChart" component={StepsCounterChartScreen} />
    </Stack.Navigator>
  );
}
