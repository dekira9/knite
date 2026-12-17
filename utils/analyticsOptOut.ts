import AsyncStorage from '@react-native-async-storage/async-storage';

/** Set on our own devices (Settings: hold the title) so they do not count as users. */
export const ANALYTICS_OPT_OUT_KEY = 'analyticsOptOut';

let optedOut = false;

/** Dev builds and opted-out devices send nothing to Amplitude. */
export function isAnalyticsOff(isDev: boolean = __DEV__): boolean {
  return isDev || optedOut;
}

export function isAnalyticsOptedOut(): boolean {
  return optedOut;
}

/** Call before the first event: opted-out devices must not send even one. */
export async function loadAnalyticsOptOut(): Promise<void> {
  try {
    optedOut = (await AsyncStorage.getItem(ANALYTICS_OPT_OUT_KEY)) === '1';
  } catch (error) {
    console.error('Failed to load analytics opt-out:', error);
  }
}

export async function setAnalyticsOptOut(value: boolean): Promise<void> {
  optedOut = value;
  try {
    if (value) {
      await AsyncStorage.setItem(ANALYTICS_OPT_OUT_KEY, '1');
    } else {
      await AsyncStorage.removeItem(ANALYTICS_OPT_OUT_KEY);
    }
  } catch (error) {
    console.error('Failed to save analytics opt-out:', error);
  }
}
