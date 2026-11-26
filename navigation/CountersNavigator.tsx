import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import CountersListScreen from '@/screens/counter/CountersList';
import CounterScreen from '@/screens/counter/Counter';
import ShapeCounterInputScreen from '@/screens/counter/ShapeCounterInput';
import ShapeCounterChartScreen from '@/screens/counter/ShapeCounterChart';

const Stack = createStackNavigator();

/**
 * Counter tab: the knitter's own row counters (`Counters`), one counter (`Counter`)
 * and the trapezoid drawing of a raglan counter (`ShapeCounterInput`) with its chart
 * (`ShapeCounterChart`).
 */
export default function CountersNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Counters" component={CountersListScreen} />
      <Stack.Screen name="Counter" component={CounterScreen} />
      <Stack.Screen name="ShapeCounterInput" component={ShapeCounterInputScreen} />
      <Stack.Screen name="ShapeCounterChart" component={ShapeCounterChartScreen} />
    </Stack.Navigator>
  );
}
