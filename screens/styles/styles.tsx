import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import {
  useNavigation,
  NavigationProp,
  ParamListBase,
} from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import i18n from '@/utils/translations';
import introState from '@/state/introState';
import { observer } from 'mobx-react-lite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Colors } from '@/constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { track } from '@/utils/analytics';
import {
  counterDisplayName,
  latestProjectPlanCounter,
} from '@/state/knitPlanProjectSync';
import { planProgressText } from '@/screens/counter/listParts/CounterCard';

const HOME_BG_TOP = '#F5F0ED';
const HOME_BG_BOTTOM = '#F4F0ED';
const HOME_GOLD = '#B8956A';
const HOME_INK = '#2A2A2A';
const HOME_FEATURES = [
  {
    key: 'calc',
    image: require('@/assets/images/calc.svg'),
    labelKey: 'homeFeatureCalc' as const,
  },
  {
    key: 'ragl',
    image: require('@/assets/images/ragl.svg'),
    labelKey: 'homeFeatureRaglan' as const,
  },
  {
    key: 'siz',
    image: require('@/assets/images/siz.svg'),
    labelKey: 'homeFeatureSize' as const,
  },
];

export default observer(() => {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isCompact = windowHeight < 740;
  const [activeFeatureKey, setActiveFeatureKey] = React.useState<string | null>(
    null,
  );

  const topPad = insets.top + (isCompact ? 8 : 12);
  // Tab bar (~66+) + room for multi-line feature captions under the icons.
  const bottomPad = 56 + Math.max(insets.bottom, 8) + 10 + 48;

  const continueCounter = latestProjectPlanCounter();
  const continueProgress = continueCounter
    ? planProgressText(continueCounter.id)
    : null;

  const beginFlow = (mode: 'sample' | 'custom') => {
    introState.prepareStyleChoice(mode);
    track('flow_started', { mode, source: 'sweater_home' });
    navigation.navigate('ChooseStyle');
  };

  return (
    <ScrollView
      style={[styles.homeContainer, { paddingTop: topPad }]}
      contentContainerStyle={[
        styles.homeContent,
        { paddingBottom: bottomPad },
      ]}
      bounces
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar style="dark" />

      <View style={styles.homeTop}>
        <View style={styles.homePadded}>
          <Image
            source={require('@/assets/images/zn.svg')}
            style={[
              styles.brandMark,
              isCompact && styles.brandMarkCompact,
            ]}
            contentFit="contain"
          />

          <Text style={styles.brandLine1}>{i18n.t('homeBrandLine1')}</Text>
          <Text
            style={[styles.brandLine2, isCompact && styles.brandLine2Compact]}
          >
            {i18n.t('homeBrandLine2')}
          </Text>
          <Text style={[styles.tagline, isCompact && styles.taglineCompact]}>
            {i18n.t('homeTagline')}
          </Text>
        </View>

        <Image
          source={require('@/assets/images/home1.svg')}
          style={styles.heroImage}
          contentFit="contain"
        />
      </View>

      <View style={styles.homeBottom}>
        {continueCounter ? (
          <TouchableOpacity
            style={styles.continueStrip}
            onPress={() => {
              track('continue_knitting_tapped', { source: 'planner' });
              navigation.navigate('Counter', { counterId: continueCounter.id });
            }}
            accessibilityRole="button"
          >
            <View style={styles.continueTextWrap}>
              <Text style={styles.continueTitle}>
                {i18n.t('homeContinueKnitting')}
              </Text>
              <Text style={styles.continueDetail} numberOfLines={1}>
                {continueProgress
                  ? `${counterDisplayName(continueCounter)} · ${continueProgress.rowLabel}`
                  : counterDisplayName(continueCounter)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={Colors.light.tint} />
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          style={styles.createButton}
          onPress={() => beginFlow('custom')}
        >
          <Text style={styles.createButtonText}>{i18n.t('createNewProject')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.exampleLink}
          onPress={() => beginFlow('sample')}
        >
          <Text style={styles.exampleLinkText}>{i18n.t('viewExample')}</Text>
        </TouchableOpacity>

        <View style={styles.featuresRow}>
          {HOME_FEATURES.map((feature) => {
            const isActive = activeFeatureKey === feature.key;
            const label = i18n.t(feature.labelKey);
            return (
              <TouchableOpacity
                key={feature.key}
                style={styles.featureItem}
                onPress={() =>
                  setActiveFeatureKey((prev) =>
                    prev === feature.key ? null : feature.key,
                  )
                }
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: isActive }}
              >
                <Image
                  source={feature.image}
                  style={styles.featureIcon}
                  contentFit="contain"
                />
                {isActive ? (
                  <Text style={styles.featureLabel}>{label}</Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  homeContainer: {
    flex: 1,
    backgroundColor: HOME_BG_BOTTOM,
  },
  homeContent: {
    alignItems: 'center',
  },
  homeTop: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: HOME_BG_TOP,
  },
  homeBottom: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: HOME_BG_BOTTOM,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  homePadded: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  brandMark: {
    width: 72,
    height: 72,
    marginBottom: 18,
  },
  brandMarkCompact: {
    width: 56,
    height: 56,
    marginBottom: 10,
  },
  brandLine1: {
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: 3,
    color: HOME_INK,
    textAlign: 'center',
  },
  brandLine2: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: HOME_INK,
    textAlign: 'center',
    marginTop: 2,
  },
  brandLine2Compact: {
    fontSize: 24,
  },
  tagline: {
    marginTop: 14,
    marginBottom: 16,
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 3.5,
    color: HOME_GOLD,
    textAlign: 'center',
  },
  taglineCompact: {
    marginTop: 10,
    marginBottom: 10,
  },
  heroImage: {
    width: '100%',
    aspectRatio: 853 / 763,
  },
  continueStrip: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e6ddd0',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  continueTextWrap: {
    flex: 1,
    marginRight: 8,
  },
  continueTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: HOME_INK,
  },
  continueDetail: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '500',
    color: Colors.light.tint,
  },
  featuresRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 24,
    marginBottom: 16,
    gap: 8,
  },
  featureItem: {
    flex: 1,
    alignItems: 'center',
    minHeight: 96,
  },
  featureIcon: {
    width: 44,
    height: 44,
  },
  featureLabel: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 16,
    color: '#555',
    textAlign: 'center',
  },
  createButton: {
    width: '100%',
    backgroundColor: Colors.light.tint,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  exampleLink: {
    marginTop: 14,
    paddingVertical: 6,
  },
  exampleLinkText: {
    fontSize: 14,
    color: HOME_GOLD,
    fontWeight: '500',
    textAlign: 'center',
  },
});
