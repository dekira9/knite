import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { observer } from 'mobx-react-lite';
import onboardingState from '@/state/onboardingState';
import i18n from '@/utils/translations';
import { track } from '@/utils/analytics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import { RESULT_COLORS } from '@/screens/styles/input/result/resultSharedStyles';

type Slide = {
  key: string;
  titleKey: string;
  textKey: string;
  /** Picture from the app; without one the slide draws its own (`chart` or `counter`). */
  image?: number;
};

const SLIDES: Slide[] = [
  {
    key: 'plan',
    titleKey: 'introPlanTitle',
    textKey: 'introPlanText',
    image: require('@/assets/images/planOaz1.png'),
  },
  {
    key: 'steps',
    titleKey: 'introStepsTitle',
    textKey: 'introStepsText',
    image: require('@/assets/images/increasesO.png'),
  },
  {
    key: 'chart',
    titleKey: 'introChartsTitle',
    textKey: 'introChartsText',
  },
  { key: 'counter', titleKey: 'introCounterTitle', textKey: 'introCounterText' },
];

const ACCENT = '#009FE3';

/** Column colours of the mini chart: sleeve | raglan | back | raglan | sleeve (chart colours). */
const CHART_COLUMNS = [
  ...Array(4).fill(RESULT_COLORS.sleeve),
  RESULT_COLORS.raglan,
  ...Array(6).fill(RESULT_COLORS.back),
  RESULT_COLORS.raglan,
  ...Array(4).fill(RESULT_COLORS.sleeve),
] as string[];
const CHART_ROWS = 10;

function ChartPicture() {
  return (
    <View style={styles.chart}>
      {Array.from({ length: CHART_ROWS }, (_, row) => (
        <View key={row} style={styles.chartRow}>
          {CHART_COLUMNS.map((color, col) => {
            // Top row is the ribbing; every other row has an increase on both sides of each raglan line.
            const nextToRaglan =
              color !== RESULT_COLORS.raglan &&
              (CHART_COLUMNS[col - 1] === RESULT_COLORS.raglan ||
                CHART_COLUMNS[col + 1] === RESULT_COLORS.raglan);
            const increase = row % 2 === 1 && nextToRaglan;
            const fill = row === 0 ? RESULT_COLORS.lastRowCollar : increase ? '#fff' : color;
            return (
              <View key={col} style={[styles.chartCell, { backgroundColor: fill }]}>
                {increase ? <Text style={styles.chartMark}>+</Text> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function CounterPicture() {
  return (
    <View style={styles.counter}>
      <Text style={styles.counterSign}>−</Text>
      <View style={styles.counterDial}>
        <Text style={styles.counterValue}>12</Text>
      </View>
      <Text style={styles.counterSign}>+</Text>
    </View>
  );
}

/** What the app does, shown once after the units step (skippable). */
const IntroScreen = observer(() => {
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  // Keep the button clear of the phone's system navigation bar (Android 3-button bar, iOS home indicator).
  const { bottom } = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  // Re-render when the language changes.
  void onboardingState.language;

  const isLast = index === SLIDES.length - 1;

  const finish = (skipped: boolean) => {
    track('onboarding_intro_finished', { skipped, slide: SLIDES[index].key });
    navigation.reset({ index: 0, routes: [{ name: 'Main' as never }] });
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < SLIDES.length) setIndex(next);
  };

  const goNext = () => {
    if (isLast) {
      finish(false);
      return;
    }
    scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
    setIndex(index + 1);
  };

  return (
    <View style={[styles.container, { paddingBottom: bottom + 24 }]}>
      <View style={styles.topBar}>
        {!isLast ? (
          <TouchableOpacity onPress={() => finish(true)} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.skip}>{i18n.t('introSkip')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        {SLIDES.map((slide) => (
          <View key={slide.key} style={[styles.slide, { width }]}>
            <View style={styles.pictureBox}>
              {slide.image !== undefined ? (
                <Image source={slide.image} style={styles.picture} contentFit="contain" />
              ) : slide.key === 'chart' ? (
                <ChartPicture />
              ) : (
                <CounterPicture />
              )}
            </View>
            <Text style={styles.title}>{i18n.t(slide.titleKey)}</Text>
            <Text style={styles.text}>{i18n.t(slide.textKey)}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {SLIDES.map((slide, i) => (
          <View key={slide.key} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      <TouchableOpacity style={styles.button} onPress={goNext} accessibilityRole="button">
        <Text style={styles.buttonText}>{i18n.t(isLast ? 'introStart' : 'next')}</Text>
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  topBar: {
    height: 44,
    paddingHorizontal: 20,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skip: {
    fontSize: 16,
    color: '#6b7280',
  },
  pager: {
    flex: 1,
  },
  slide: {
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pictureBox: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 340,
    borderRadius: 16,
    backgroundColor: '#F4F5F7',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 28,
  },
  picture: {
    width: '90%',
    height: '90%',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 12,
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
    color: '#4b5563',
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 4,
  },
  dotActive: {
    width: 20,
    backgroundColor: ACCENT,
  },
  button: {
    marginHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    // Same blue as the "Next" buttons of the measurement screens (light theme: onboarding is always white).
    backgroundColor: Colors.light.tint,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
  },
  chart: {
    borderWidth: 1,
    borderColor: '#9CA3AF',
  },
  chartRow: {
    flexDirection: 'row',
  },
  chartCell: {
    width: 16,
    height: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartMark: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterSign: {
    fontSize: 44,
    color: '#9CA3AF',
    paddingHorizontal: 22,
  },
  counterDial: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 6,
    borderColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  counterValue: {
    fontSize: 56,
    fontWeight: '700',
    color: '#1A1A1A',
  },
});

export default IntroScreen;
