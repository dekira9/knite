import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ANALYTICS_OPT_OUT_KEY,
  isAnalyticsOff,
  isAnalyticsOptedOut,
  loadAnalyticsOptOut,
  setAnalyticsOptOut,
} from '@/utils/analyticsOptOut';

describe('analytics opt-out', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await loadAnalyticsOptOut();
  });

  it('counts production users and never counts dev builds', () => {
    expect(isAnalyticsOff(false)).toBe(false);
    expect(isAnalyticsOff(true)).toBe(true);
  });

  it('remembers an opted-out device after a restart', async () => {
    await AsyncStorage.setItem(ANALYTICS_OPT_OUT_KEY, '1');
    await loadAnalyticsOptOut();
    expect(isAnalyticsOptedOut()).toBe(true);
    expect(isAnalyticsOff(false)).toBe(true);
  });

  it('can be switched on and back off', async () => {
    await setAnalyticsOptOut(true);
    expect(await AsyncStorage.getItem(ANALYTICS_OPT_OUT_KEY)).toBe('1');
    expect(isAnalyticsOff(false)).toBe(true);
    await setAnalyticsOptOut(false);
    expect(await AsyncStorage.getItem(ANALYTICS_OPT_OUT_KEY)).toBeNull();
    expect(isAnalyticsOff(false)).toBe(false);
  });
});
