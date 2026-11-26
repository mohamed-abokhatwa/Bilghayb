import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Card, GoldButton, Ornament, Txt } from '../components/ui';
import { colors, column, gradients, radius, space } from '../theme';
import { useApp } from '../lib/store';
import { normalizeRecoveryCode } from '../lib/recovery';
import { scheduleReminders } from '../lib/notifications';

/** Opens a saved account on a new phone with its recovery code. */
export default function Restore() {
  const { t, rtl, locale, restoreAccount } = useApp();
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const code = normalizeRecoveryCode(input);

  const restore = async () => {
    if (!code) return;
    setBusy(true);
    setError(false);
    const ok = await restoreAccount(code);
    setBusy(false);
    if (!ok) return setError(true);
    scheduleReminders(locale, true, true).catch(() => {});
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <LinearGradient colors={gradients.screen} style={StyleSheet.absoluteFill} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingTop: insets.top + space.md, paddingHorizontal: space.lg, paddingBottom: space.lg }, column]}
      >
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('cancel')}>
          <Ionicons name={rtl ? 'chevron-forward' : 'chevron-back'} size={24} color={colors.textMuted} />
        </Pressable>
        <Txt v="heading" style={{ marginTop: space.lg }}>{t('restoreTitle')}</Txt>
        <Ornament />
        <Card>
          <Txt v="small">{t('restoreBody')}</Txt>
          <TextInput
            value={input}
            onChangeText={(v) => {
              setInput(v);
              setError(false);
            }}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            placeholderTextColor={colors.textFaint}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            maxLength={24}
            style={styles.input}
            accessibilityLabel={t('restoreTitle')}
          />
          {error && (
            <Txt v="small" style={{ color: colors.danger, marginTop: space.sm }}>{t('restoreWrong')}</Txt>
          )}
        </Card>
      </ScrollView>
      <View style={[{ padding: space.lg, paddingBottom: insets.bottom + space.lg }, column]}>
        <Pressable
          onPress={() => setAgreed(!agreed)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: 10, marginBottom: space.md }}
        >
          <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={22} color={colors.gold} />
          <Txt v="small" style={{ flex: 1, fontSize: 12, lineHeight: 18 }}>{t('iAgreeTerms')}</Txt>
        </Pressable>
        <GoldButton label={t('restoreButton')} onPress={restore} loading={busy} disabled={!code || !agreed} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  input: {
    marginTop: space.md,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 14,
    color: colors.ivory,
    fontSize: 20,
    letterSpacing: 2,
    textAlign: 'center',
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
});
