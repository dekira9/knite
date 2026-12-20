import React, { useRef, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { observer } from 'mobx-react-lite';
import { HapticTab } from '../components/HapticTab';
import KnittingChartsPickerModal, {
  type KnittingChartScreen,
} from '../components/KnittingChartsPickerModal';
import { Colors } from '../constants/Colors';
import { useColorScheme } from '../hooks/useColorScheme';
import StylesNavigator from './StylesNavigator';
import CountersNavigator from './CountersNavigator';
import SettingsScreen from '@/screens/settings';
import introState from '@/state/introState';
import {
  useTabBarExtrasMode,
  type TabBarExtrasMode,
} from './editParametersTabVisibility';
import { useMyProjectsTabActive } from './myProjectsTabActive';
import i18n from '@/utils/translations';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { track } from '@/utils/analytics';

const Tab = createBottomTabNavigator();

/** Shared display size so all custom tab icons align visually. */
function tabIconDim(size?: number) {
  return (size ?? 24) + 20;
}

const tabLabelTextStyle = {
  fontSize: 10,
  textAlign: 'center' as const,
  includeFontPadding: false,
  // The tab item pads its content; with six tabs "Параметры" needs that room too.
  marginHorizontal: -8,
};

/**
 * Six tabs share the width on result screens; with a large system font the labels
 * would be cut ("Параме…"), so they grow at most this much with the font setting.
 */
const TAB_LABEL_MAX_FONT_SCALE = 1;

function PlaceholderScreen() {
  return <View />;
}

function ModeTabButton({
  props,
  modes,
}: {
  props: BottomTabBarButtonProps;
  modes: TabBarExtrasMode[];
}) {
  const mode = useTabBarExtrasMode();
  if (!modes.includes(mode)) return null;
  return <HapticTab {...props} />;
}

function StylesTabIcon({ color, size }: { color: string; size?: number }) {
  const projectsActive = useMyProjectsTabActive();
  const extrasMode = useTabBarExtrasMode();
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  const forceInactive = projectsActive || extrasMode === 'charts';
  const iconColor = forceInactive ? Colors[theme].tabIconDefault : color;
  const dim = tabIconDim(size);
  return (
    <Image
      source={require('@/assets/images/icsweater.png')}
      style={{ width: dim, height: dim, tintColor: iconColor }}
      contentFit="contain"
      tintColor={iconColor}
    />
  );
}

function StylesTabLabel({ color }: { color: string }) {
  const projectsActive = useMyProjectsTabActive();
  const extrasMode = useTabBarExtrasMode();
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  const forceInactive = projectsActive || extrasMode === 'charts';
  const labelColor = forceInactive ? Colors[theme].tabIconDefault : color;
  return (
    <Text
      style={{
        color: labelColor,
        ...tabLabelTextStyle,
      }}
      numberOfLines={1}
      maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE}
    >
      {i18n.t('styles')}
    </Text>
  );
}

function ChartsTabIcon({ size }: { size?: number }) {
  const chartsActive = useTabBarExtrasMode() === 'charts';
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  const color = chartsActive
    ? Colors[theme].tabIconSelected
    : Colors[theme].tabIconDefault;
  const dim = tabIconDim(size);
  // SVG is square; size by height so a wider box still scales the icon up.
  const width = Math.round(dim * 1.0);
  const height = Math.round(dim * 0.9);
  return (
    <Image
      source={require('@/assets/images/iccharts.svg')}
      style={{ width, height, tintColor: color }}
      contentFit="contain"
      tintColor={color}
    />
  );
}

function ChartsTabLabel() {
  const chartsActive = useTabBarExtrasMode() === 'charts';
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  const color = chartsActive
    ? Colors[theme].tabIconSelected
    : Colors[theme].tabIconDefault;
  return (
    <Text
      style={{
        color,
        ...tabLabelTextStyle,
      }}
      numberOfLines={1}
      maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE}
    >
      {i18n.t('tabCharts')}
    </Text>
  );
}

function MyProjectsTabIcon({ size }: { size?: number }) {
  const projectsActive = useMyProjectsTabActive();
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  const color = projectsActive
    ? Colors[theme].tabIconSelected
    : Colors[theme].tabIconDefault;
  const dim = tabIconDim(size);
  return (
    <Image
      source={require('@/assets/images/icknit-tab.png')}
      style={{ width: dim, height: dim, tintColor: color }}
      contentFit="contain"
      tintColor={color}
    />
  );
}

function MyProjectsTabLabel() {
  const projectsActive = useMyProjectsTabActive();
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  const color = projectsActive
    ? Colors[theme].tabIconSelected
    : Colors[theme].tabIconDefault;
  return (
    <Text
      style={{
        color,
        ...tabLabelTextStyle,
      }}
      numberOfLines={1}
      maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE}
    >
      {i18n.t('tabProjects')}
    </Text>
  );
}

function RegionTabIcon({ color, size }: { color: string; size?: number }) {
  const dim = tabIconDim(size);
  return (
    <Image
      source={require('@/assets/images/icregion.png')}
      style={{ width: dim, height: dim, tintColor: color }}
      contentFit="contain"
      tintColor={color}
    />
  );
}

function CounterTabIcon({ color, size }: { color: string; size?: number }) {
  // Same box as the PNG tab icons, so it stands as tall as they do; the glyph
  // sits inside the box (a bare font icon gets its top clipped by the tab slot).
  const dim = tabIconDim(size);
  return (
    <View style={{ width: dim, height: dim, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialCommunityIcons
        name="counter"
        size={dim - 4}
        color={color}
        style={{ lineHeight: dim - 4 }}
      />
    </View>
  );
}

/** Plain tab label, the same font as the custom Styles / Projects / Charts labels. */
function TabLabel({ color, text }: { color: string; text: string }) {
  return (
    <Text
      style={{ color, ...tabLabelTextStyle }}
      numberOfLines={1}
      maxFontSizeMultiplier={TAB_LABEL_MAX_FONT_SCALE}
    >
      {text}
    </Text>
  );
}

function ParametersTabIcon({ color, size }: { color: string; size?: number }) {
  const dim = tabIconDim(size);
  return (
    <Image
      source={require('@/assets/images/param.png')}
      style={{ width: dim, height: dim, tintColor: color }}
      contentFit="contain"
      tintColor={color}
    />
  );
}

export default observer(function MainNavigator() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? 'dark' : 'light';
  const insets = useSafeAreaInsets();
  const [chartsPickerVisible, setChartsPickerVisible] = useState(false);
  const tabNavigationRef = useRef<NavigationProp<ParamListBase> | null>(null);
  // Subscribe to locale so tab titles refresh after language change.
  void i18n.t('tabRegion');

  const openChart = (screen: KnittingChartScreen) => {
    setChartsPickerVisible(false);
    tabNavigationRef.current?.navigate('Styles', {
      screen: 'Raglan',
      params: { screen },
    });
  };

  const tabBarBottomPad = Math.max(insets.bottom, 8);

  return (
    <>
      <Tab.Navigator
        initialRouteName="Styles"
        screenOptions={{
          tabBarActiveTintColor: Colors[theme].tint,
          tabBarInactiveTintColor: Colors[theme].tabIconDefault,
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarIconStyle: {
            marginTop: 4,
            marginBottom: 4,
          },
          tabBarLabelStyle: {
            ...tabLabelTextStyle,
          },
          tabBarStyle: {
            backgroundColor: Colors[theme].background,
            borderTopColor: '#E5E7EB',
            borderTopWidth: 1,
            height: 56 + tabBarBottomPad + 10,
            paddingTop: 6,
            paddingBottom: tabBarBottomPad,
          },
        }}
      >
        <Tab.Screen
          name="Styles"
          component={StylesNavigator}
          options={{
            title: i18n.t('styles'),
            tabBarIcon: ({ color, size }) => (
              <StylesTabIcon color={color} size={size} />
            ),
            tabBarLabel: ({ color }) => <StylesTabLabel color={color} />,
          }}
        />
        <Tab.Screen
          name="MyProjects"
          component={PlaceholderScreen}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              introState.setAwaitingStyleChoice(false);
              introState.setStyleChoiceMode(null);
              navigation.navigate('Styles', {
                state: {
                  routes: [{ name: 'StylesHome' }, { name: 'MyProjects' }],
                  index: 1,
                },
              });
            },
          })}
          options={{
            title: i18n.t('tabProjects'),
            tabBarIcon: ({ size }) => <MyProjectsTabIcon size={size} />,
            tabBarLabel: () => <MyProjectsTabLabel />,
          }}
        />
        <Tab.Screen
          name="RowCounters"
          component={CountersNavigator}
          listeners={{
            tabPress: () => track('counter_list_opened', { source: 'tab' }),
          }}
          options={{
            title: i18n.t('tabCounter'),
            tabBarLabel: ({ color }) => (
              <TabLabel color={color} text={i18n.t('tabCounter')} />
            ),
            tabBarIcon: ({ color, size }) => (
              <CounterTabIcon color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="EditParameters"
          component={PlaceholderScreen}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              navigation.navigate('Styles', {
                screen: 'Input',
                params: {
                  screen: 'Head',
                  params: { returnTo: 'Result' },
                },
              });
            },
          })}
          options={{
            title: i18n.t('tabParameters'),
            tabBarLabel: ({ color }) => (
              <TabLabel color={color} text={i18n.t('tabParameters')} />
            ),
            tabBarIcon: ({ color, size }) => (
              <ParametersTabIcon color={color} size={size} />
            ),
            tabBarButton: (props) => (
              <ModeTabButton props={props} modes={['result']} />
            ),
          }}
        />
        <Tab.Screen
          name="KnittingCharts"
          component={PlaceholderScreen}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              tabNavigationRef.current = navigation;
              setChartsPickerVisible(true);
            },
          })}
          options={{
            title: i18n.t('tabCharts'),
            tabBarIcon: ({ size }) => <ChartsTabIcon size={size} />,
            tabBarLabel: () => <ChartsTabLabel />,
            tabBarButton: (props) => (
              <ModeTabButton props={props} modes={['result', 'charts']} />
            ),
          }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          listeners={({ navigation }) => ({
            // Remember the tab Settings was opened from: its close button returns there.
            tabPress: (e) => {
              const state = navigation.getState();
              const from = state.routes[state.index]?.name;
              if (!from || from === 'Settings') {
                return;
              }
              e.preventDefault();
              navigation.navigate('Settings', { returnTo: from });
            },
          })}
          options={{
            title: i18n.t('tabRegion'),
            tabBarLabel: ({ color }) => (
              <TabLabel color={color} text={i18n.t('tabRegion')} />
            ),
            tabBarIcon: ({ color, size }) => (
              <RegionTabIcon color={color} size={size} />
            ),
          }}
        />
      </Tab.Navigator>

      <KnittingChartsPickerModal
        visible={chartsPickerVisible}
        onClose={() => setChartsPickerVisible(false)}
        onSelect={openChart}
      />
    </>
  );
});
