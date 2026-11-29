import { router } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, PressableScale, Row, Txt } from './ui';
import { colors, space } from '../theme';
import { useApp } from '../lib/store';
import { countryFlag } from '../lib/content';
import { num } from '../lib/format';
import type { CommunityStats } from '../lib/types';

/** Small summary of the whole community on the Today tab; opens the Community screen. */
export function CommunityCard({ stats }: { stats: CommunityStats | null }) {
  const { t, rtl } = useApp();
  if (!stats || stats.members < 1) return null;
  return (
    <PressableScale onPress={() => router.push('/community')} accessibilityLabel={t('community')}>
      <Card style={{ marginTop: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Txt v="label">{t('community')}</Txt>
          <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.textFaint} />
        </Row>
        <Row gap={space.md} style={{ marginTop: space.sm }}>
          <View style={styles.icon}>
            <Ionicons name="people-outline" size={22} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="heading" style={{ fontSize: 19, lineHeight: 24 }}>
              {t('communitySummary', { members: num(stats.members), countries: num(stats.countries) })}
            </Txt>
            <Txt v="small" style={{ color: colors.gold }}>
              {t('communityToday', { n: num(stats.duasToday) })}
            </Txt>
          </View>
        </Row>
        {stats.topCountries.length > 0 && (
          <Txt v="small" style={{ marginTop: space.sm, fontSize: 18, lineHeight: 24, letterSpacing: 2 }} numberOfLines={1}>
            {stats.topCountries.slice(0, 10).map((c) => countryFlag(c.code)).join(' ')}
          </Txt>
        )}
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
