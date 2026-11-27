import { useMemo, useState } from 'react';
import { FlatList, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Txt, haptic } from './ui';
import { colors, radius, space } from '../theme';
import { useApp } from '../lib/store';
import { COUNTRIES, countryFlag, countryName } from '../lib/content';

/** A field showing the chosen country; tapping it opens a searchable list of every country. */
export function CountryPicker({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const { t, locale, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const named = COUNTRIES.filter((c) => c.code !== 'XX').map((c) => ({ ...c, name: countryName(c.code, locale) }));
    named.sort((a, b) => a.name.localeCompare(b.name, locale));
    const other = COUNTRIES.find((c) => c.code === 'XX')!;
    return [...named, { ...other, name: countryName('XX', locale) }];
  }, [locale]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) => c.name.toLowerCase().includes(q) || c.en.toLowerCase().includes(q) || c.ar.includes(q) || c.code.toLowerCase() === q,
    );
  }, [list, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('yourCountry')}
        style={[styles.field, { flexDirection: rtl ? 'row-reverse' : 'row' }]}
      >
        <Txt style={{ fontSize: 22, lineHeight: 28 }}>{countryFlag(value)}</Txt>
        <Txt style={{ flex: 1, textAlign: rtl ? 'right' : 'left' }}>{countryName(value, locale)}</Txt>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <View style={[styles.sheet, { paddingTop: Platform.OS === 'ios' ? space.md : insets.top + space.md }]}>
          <View style={[styles.header, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Txt v="title" style={{ flex: 1, textAlign: rtl ? 'right' : 'left' }}>{t('yourCountry')}</Txt>
            <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('cancel')}>
              <Ionicons name="close" size={26} color={colors.textMuted} />
            </Pressable>
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('searchCountry')}
            placeholderTextColor={colors.textFaint}
            autoCorrect={false}
            clearButtonMode="while-editing"
            style={[styles.search, { textAlign: rtl ? 'right' : 'left' }]}
          />
          <FlatList
            data={shown}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={30}
            contentContainerStyle={{ paddingBottom: insets.bottom + space.lg }}
            renderItem={({ item }) => {
              const active = item.code === value;
              return (
                <Pressable
                  onPress={() => {
                    haptic.select();
                    onChange(item.code);
                    close();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }, active && styles.rowActive]}
                >
                  <Txt style={{ fontSize: 22, lineHeight: 28 }}>{item.flag}</Txt>
                  <Txt style={{ flex: 1, textAlign: rtl ? 'right' : 'left', color: active ? colors.gold : colors.text }}>
                    {item.name}
                  </Txt>
                  {active && <Ionicons name="checkmark" size={20} color={colors.gold} />}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
  },
  sheet: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.lg },
  header: { alignItems: 'center', marginBottom: space.md },
  search: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 16,
    marginBottom: space.sm,
  },
  row: { alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: space.sm, borderRadius: radius.sm },
  rowActive: { backgroundColor: colors.surfaceRaised },
});
