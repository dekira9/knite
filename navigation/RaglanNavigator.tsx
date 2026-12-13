import React, { useCallback } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { View, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { observer } from 'mobx-react-lite';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';
import i18n from '../utils/translations';
import { setTabBarExtrasMode, clearTabBarExtrasModeIf } from './editParametersTabVisibility';
import introState from '@/state/introState';
import { toRaglanStyleId } from '@/constants/samplePresets';
import { track } from '@/utils/analytics';

import RaglanIndexScreen from '@/screens/styles/raglan/index';
import RibbingScreen from '@/screens/styles/raglan/ribbing';
import BackScreen from '@/screens/styles/raglan/back';
import FrontScreen from '@/screens/styles/raglan/front';
import SleeveScreen from '@/screens/styles/raglan/sleeve';

const Stack = createStackNavigator();

function trackChartOpened(chart: 'ribbing' | 'back' | 'front' | 'sleeve') {
  track('chart_opened', {
    chart,
    style: toRaglanStyleId(introState.style),
  });
}

export default observer(function RaglanNavigator() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  void i18n.t('collarKnittingChart');

  useFocusEffect(
    useCallback(() => {
      setTabBarExtrasMode('charts');
      return () => clearTabBarExtrasModeIf('charts');
    }, []),
  );

  return (
    <View style={{ flex: 1, paddingTop: 0 }}>
      <Stack.Navigator
        screenOptions={({ navigation }) => ({
          headerTitleAlign: 'center',
          headerTitleStyle: {
            fontSize: 16,
            textAlign: 'center',
          },
          headerTintColor: Colors[theme].text,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => {
                const parent = navigation.getParent();
                if (parent) {
                  parent.navigate('Result');
                } else {
                  navigation.goBack();
                }
              }}
              style={{
                marginLeft: 10,
                width: 40,
                height: 40,
                justifyContent: 'center',
              }}
              accessibilityRole="button"
              accessibilityLabel={i18n.t('knittingPlan')}
            >
              <Ionicons name="arrow-back" size={20} color={Colors[theme].tint} />
            </TouchableOpacity>
          ),
          // Same width as headerLeft so the title stays visually centered.
          headerRight: () => <View style={{ marginRight: 10, width: 40, height: 40 }} />,
        })}
      >
        <Stack.Screen
          name="Index"
          component={RaglanIndexScreen}
          options={{ presentation: 'card' }}
        />
        <Stack.Screen
          name="Ribbing"
          component={RibbingScreen}
          options={{ title: i18n.t('collarKnittingChart'), presentation: 'card' }}
          listeners={{ focus: () => trackChartOpened('ribbing') }}
        />
        <Stack.Screen
          name="Back"
          component={BackScreen}
          options={{ title: i18n.t('backKnittingChart'), presentation: 'card' }}
          listeners={{ focus: () => trackChartOpened('back') }}
        />
        <Stack.Screen
          name="Front"
          component={FrontScreen}
          options={{ title: i18n.t('frontKnittingChart'), presentation: 'card' }}
          listeners={{ focus: () => trackChartOpened('front') }}
        />
        <Stack.Screen
          name="Sleeve"
          component={SleeveScreen}
          options={{ title: i18n.t('sleeveKnittingChart'), presentation: 'card' }}
          listeners={{ focus: () => trackChartOpened('sleeve') }}
        />
      </Stack.Navigator>
    </View>
  );
});
