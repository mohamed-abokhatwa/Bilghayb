import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';
import { strings, type Locale } from './i18n';

// Local reminders work everywhere (even in demo mode). The server can also
// send pushes via the token we register.

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Once the server has this device's push token, it sends the reminders itself (and respects the
// settings synced from the Me tab). Local reminders would then arrive twice, so they are cleared.
let serverPush = false;
export async function enableServerPush() {
  serverPush = true;
  if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

/** 'granted', 'ask' (we may show the system prompt) or 'settings' (only the phone's Settings can turn it on). */
export async function permissionState(): Promise<'granted' | 'ask' | 'settings'> {
  if (Platform.OS === 'web') return 'granted';
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return 'granted';
  return cur.canAskAgain ? 'ask' : 'settings';
}

/** Asks for notifications, or opens the phone's Settings when the system prompt can no longer be shown. */
export async function turnOnNotifications(): Promise<boolean> {
  const st = await permissionState();
  if (st === 'granted') return true;
  if (st === 'settings') {
    await Linking.openSettings().catch(() => {});
    return false;
  }
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function ensurePermission() {
  if (Platform.OS === 'web') return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function getPushToken(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  try {
    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
      Constants.easConfig?.projectId;
    if (!projectId) return null;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch {
    return null;
  }
}

export async function scheduleReminders(locale: Locale, morning: boolean, special: boolean) {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await ensurePermission())) return;
  if (serverPush) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      // eslint-disable-next-line import/namespace -- re-exported through nested modules; tsc verifies it
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const s = strings[locale];
  const channel = Platform.OS === 'android' ? { channelId: 'reminders' } : {};

  if (morning) {
    await Notifications.scheduleNotificationAsync({
      content: { title: s.yourPersonToday + ' 🤍', body: s.ob2Body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 6, minute: 0, ...channel },
    });
  }
  if (special) {
    // Last third of the night (approx.)
    await Notifications.scheduleNotificationAsync({
      content: { title: s.specialTime, body: s.notifNightBody },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 3, minute: 30, ...channel },
    });
    // Friday, last hour before Maghrib (approx.). Weekday: 1 = Sunday … 6 = Friday.
    await Notifications.scheduleNotificationAsync({
      content: { title: s.specialTime, body: s.notifFridayBody },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 6, hour: 17, minute: 0, ...channel },
    });
  }
}
