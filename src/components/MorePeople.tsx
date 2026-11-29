import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GoldButton, Loader, Row, Txt, haptic } from './ui';
import { NeedCard } from './NeedCard';
import { colors, radius, space } from '../theme';
import { useApp } from '../lib/store';
import type { Need } from '../lib/types';

/**
 * Shown on Today once the daily person is done: a few more people still waiting for a dua,
 * each with a one-tap "Pray" button, and "Show more" for the next few.
 */
export function MorePeople({ onReport, onPrayed }: { onReport: (id: string) => void; onPrayed?: () => void }) {
  const { t, api, version } = useApp();
  const [list, setList] = useState<Need[] | null>(null);
  const [done, setDone] = useState<Record<string, true>>({});
  const [busy, setBusy] = useState(false);

  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    api
      .morePeople(3)
      .then((next) => alive && (setList(next), setDone({})))
      .catch(() => alive && setList((l) => l ?? []))
      .finally(() => alive && setBusy(false));
    return () => {
      alive = false;
    };
  }, [api, version, round]);

  const load = () => {
    setBusy(true);
    setRound((r) => r + 1);
  };

  const pray = async (id: string) => {
    haptic.success();
    setDone((d) => ({ ...d, [id]: true }));
    await api.markPrayed(id).catch(() => {});
    onPrayed?.();
  };

  const allDone = !!list?.length && list.every((n) => done[n.id]);

  return (
    <View style={{ marginTop: space.lg }}>
      <Txt v="heading" style={{ fontSize: 19, lineHeight: 24 }}>
        {t('morePeopleTitle')}
      </Txt>
      <Txt v="small" style={{ marginTop: 2, marginBottom: space.md }}>
        {t('morePeopleSub')}
      </Txt>

      {list === null ? (
        <Loader />
      ) : list.length === 0 ? (
        <Txt v="small" center style={{ color: colors.textFaint, marginBottom: space.md }}>
          {t('noMorePeople')}
        </Txt>
      ) : (
        list.map((n) => {
          const isDone = !!done[n.id];
          return (
            <NeedCard
              key={n.id}
              need={n}
              onReport={onReport}
              footer={
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt v="small" style={{ color: colors.gold, flex: 1 }}>
                    {isDone ? 'وَلَكَ بِمِثْلٍ' : n.prayedCount > 0 ? t('prayedByOthers', { n: n.prayedCount }) : ''}
                  </Txt>
                  <Pressable
                    disabled={isDone}
                    onPress={() => pray(n.id)}
                    style={[styles.btn, isDone && styles.btnDone]}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isDone }}
                  >
                    <Row gap={6}>
                      <Ionicons name={isDone ? 'checkmark' : 'hand-left-outline'} size={14} color={isDone ? colors.bgDeep : colors.gold} />
                      <Txt v="small" style={{ color: isDone ? colors.bgDeep : colors.goldBright }}>
                        {isDone ? t('duaMade') : t('prayShort')}
                      </Txt>
                    </Row>
                  </Pressable>
                </Row>
              }
            />
          );
        })
      )}

      {allDone && <GoldButton label={t('showMorePeople')} variant="outline" onPress={load} loading={busy} />}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong },
  btnDone: { backgroundColor: colors.gold, borderColor: colors.gold },
});
