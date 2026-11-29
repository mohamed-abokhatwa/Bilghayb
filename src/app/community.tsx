import { View, StyleSheet } from 'react-native';
import { BackHeader } from '../components/BackHeader';
import { Card, Loader, Ornament, Row, Screen, Txt } from '../components/ui';
import { colors, radius, space } from '../theme';
import { useApp, useLoad } from '../lib/store';
import { countryFlag, countryName } from '../lib/content';
import { num } from '../lib/format';
import type { CommunityStats } from '../lib/types';

/** How many people use Bil-Ghayb, where they are, and how many duas they make. */
export default function CommunityScreen() {
  const { t, locale } = useApp();
  const stats = useLoad<CommunityStats>((a) => a.communityStats());
  const s = stats.data;
  const top = s?.topCountries ?? [];
  const max = Math.max(1, ...top.map((c) => c.n));

  return (
    <Screen>
      <BackHeader />
      <Txt v="label">{t('community')}</Txt>
      <Txt v="title" style={{ marginTop: 4 }}>
        {t('communityTitle')}
      </Txt>
      <Txt v="small" style={{ marginTop: space.sm }}>
        {t('communityIntro')}
      </Txt>
      <Ornament />

      {stats.loading && !s ? (
        <Loader />
      ) : s ? (
        <>
          <Row gap={space.md}>
            <Stat value={s.members} label={t('statMembers')} big />
            <Stat value={s.countries} label={t('statCountries')} big />
          </Row>
          <Row gap={space.md} style={{ marginTop: space.md }}>
            <Stat value={s.duasTotal} label={t('statDuasTotal')} />
            <Stat value={s.duasToday} label={t('statDuasToday')} />
          </Row>
          <Row gap={space.md} style={{ marginTop: space.md }}>
            <Stat value={s.prayingToday} label={t('statPraying')} />
            <Stat value={s.answered} label={t('statAnswered')} />
          </Row>
          <Row gap={space.md} style={{ marginTop: space.md }}>
            <Stat value={s.waiting} label={t('statWaiting')} />
          </Row>

          {top.length > 0 && (
            <Card style={{ marginTop: space.lg }}>
              <Txt v="label">{t('whereWeAre')}</Txt>
              {top.map((c) => (
                <Row key={c.code} gap={10} style={{ marginTop: space.md }}>
                  <Txt style={{ fontSize: 20, lineHeight: 26 }}>{countryFlag(c.code)}</Txt>
                  <View style={{ flex: 1 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Txt v="small" numberOfLines={1} style={{ flex: 1, color: colors.text }}>
                        {countryName(c.code, locale)}
                      </Txt>
                      <Txt v="small" style={{ color: colors.gold }}>
                        {num(c.n)}
                      </Txt>
                    </Row>
                    <View style={styles.track}>
                      <View style={[styles.bar, { width: `${Math.max(4, (c.n / max) * 100)}%` }]} />
                    </View>
                  </View>
                </Row>
              ))}
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}

function Stat({ value, label, big }: { value: number; label: string; big?: boolean }) {
  return (
    <Card style={{ flex: 1 }}>
      <View style={{ alignItems: 'center', paddingVertical: big ? space.sm : 0 }}>
        <Txt v="number" center style={big ? { fontSize: 34, lineHeight: 40 } : undefined}>
          {num(value)}
        </Txt>
        <Txt v="small" center style={{ marginTop: 4 }}>
          {label}
        </Txt>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.pill, backgroundColor: 'rgba(214,186,124,0.12)', marginTop: 6, overflow: 'hidden' },
  bar: { height: 6, borderRadius: radius.pill, backgroundColor: colors.gold },
});
