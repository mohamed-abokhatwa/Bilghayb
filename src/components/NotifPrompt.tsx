import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, GoldButton, Row, Txt, haptic } from './ui';
import { colors, space } from '../theme';
import { useApp } from '../lib/store';
import { enableServerPush, getPushToken, permissionState, scheduleReminders, turnOnNotifications } from '../lib/notifications';

const WEEK = 7 * 24 * 60 * 60 * 1000;

/**
 * A gentle card on Today when notifications are off: without them people miss their daily person
 * and never hear that strangers prayed for them. "Not now" hides it for a week.
 */
export function NotifPrompt() {
  const { t, api, prefs, setPrefs, locale } = useApp();
  const [state, setState] = useState<'granted' | 'ask' | 'settings' | null>(null);
  const [now] = useState(() => Date.now());

  const wasOff = useRef(false);

  // Notifications just turned on: schedule reminders and give the server this device's push token.
  const register = useCallback(async () => {
    await scheduleReminders(locale, prefs.notifMorning, prefs.notifSpecial).catch(() => {});
    if (api.mode !== 'live') return;
    const pushToken = await getPushToken();
    if (pushToken) {
      await api.updateProfile({ pushToken }).catch(() => {});
      await enableServerPush();
    }
  }, [api, locale, prefs.notifMorning, prefs.notifSpecial]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const check = () =>
      permissionState()
        .then((s) => {
          if (s !== 'granted') wasOff.current = true;
          else if (wasOff.current) {
            wasOff.current = false;
            register();
          }
          setState(s);
        })
        .catch(() => {});
    check();
    // Coming back from the phone's Settings: hide the card if notifications were turned on there.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, [register]);

  const snoozed = !!prefs.notifPromptAt && now - prefs.notifPromptAt < WEEK;
  if (!state || state === 'granted' || snoozed) return null;

  const turnOn = async () => {
    const ok = await turnOnNotifications();
    if (!ok) return; // Settings was opened instead; the AppState check above updates the card.
    haptic.success();
    wasOff.current = false;
    setState('granted');
    await register();
  };

  return (
    <Card style={{ marginTop: space.md, borderColor: colors.lineStrong }}>
      <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
        <Ionicons name="notifications-outline" size={22} color={colors.gold} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Txt v="heading" style={{ fontSize: 18, lineHeight: 23 }}>
            {t('notifPromptTitle')}
          </Txt>
          <Txt v="small" style={{ marginTop: 4 }}>
            {t('notifPromptBody')}
          </Txt>
        </View>
      </Row>
      <Row gap={space.sm} style={{ marginTop: space.md }}>
        <GoldButton label={state === 'settings' ? t('openSettings') : t('turnOn')} onPress={turnOn} style={{ flex: 1 }} />
        <Pressable
          onPress={() => setPrefs({ notifPromptAt: Date.now() })}
          style={{ paddingHorizontal: space.md, paddingVertical: 12 }}
          accessibilityRole="button"
        >
          <Txt v="small" style={{ color: colors.textFaint }}>
            {t('notNow')}
          </Txt>
        </Pressable>
      </Row>
    </Card>
  );
}
