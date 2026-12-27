import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BackHeader } from '../components/BackHeader';
import { Card, GoldButton, Loader, Row, Txt, haptic } from '../components/ui';
import { timeAgo } from '../components/NeedCard';
import { colors, column, radius, space } from '../theme';
import { useApp } from '../lib/store';
import { countryFlag, countryName } from '../lib/content';
import { normalizeRecoveryCode } from '../lib/recovery';
import type { OwnerNeed } from '../lib/types';

/**
 * Owner-only moderation screen (English only: it is never shown to users).
 * Reported: everything users reported, newest report first. Latest: the newest posts, hidden ones included.
 */
export default function Moderator() {
  const { api } = useApp();
  const insets = useSafeAreaInsets();
  const [owner, setOwner] = useState<boolean | null>(null);
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'reported' | 'latest'>('reported');
  const [list, setList] = useState<OwnerNeed[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    api
      .amIOwner()
      .then((v) => alive && setOwner(v))
      .catch(() => alive && setOwner(false));
    return () => {
      alive = false;
    };
  }, [api]);

  useEffect(() => {
    if (!owner) return;
    let alive = true;
    api
      .ownerNeeds(view)
      .then((l) => alive && setList(l))
      .catch(() => alive && setList([]))
      .finally(() => alive && setRefreshing(false));
    return () => {
      alive = false;
    };
  }, [api, owner, view, round]);

  const reload = useCallback(() => {
    setRefreshing(true);
    setRound((r) => r + 1);
  }, []);

  const unlock = async () => {
    const c = normalizeRecoveryCode(code);
    if (!c) return setCodeErr(true);
    setBusy(true);
    const ok = await api.claimOwner(c).catch(() => false);
    setBusy(false);
    if (!ok) return setCodeErr(true);
    haptic.success();
    setOwner(true);
  };

  const setHidden = async (n: OwnerNeed, hidden: boolean) => {
    haptic.select();
    setList((l) => l?.map((x) => (x.id === n.id ? { ...x, hidden, report_count: hidden ? x.report_count : 0 } : x)) ?? l);
    await api.ownerSetHidden(n.id, hidden).catch(() => reload());
  };

  const ban = (n: OwnerNeed) => {
    const run = async () => {
      haptic.success();
      setList((l) => l?.filter((x) => x.id !== n.id) ?? l);
      await api.ownerBan(n.id).catch(() => {});
      reload();
    };
    const msg = `This deletes the author's account and all ${n.author_posts} of their posts. It cannot be undone.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msg)) run();
      return;
    }
    Alert.alert('Ban this author?', msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Ban', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <View style={styles.fill}>
      <ScrollView
        contentContainerStyle={[{ paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xl, paddingHorizontal: space.lg }, column]}
        refreshControl={owner ? <RefreshControl tintColor={colors.gold} refreshing={refreshing} onRefresh={reload} /> : undefined}
        keyboardShouldPersistTaps="handled"
      >
        <BackHeader />
        <Txt v="label">Owner</Txt>
        <Txt v="title" style={{ marginTop: 4, marginBottom: space.md }}>
          Moderator
        </Txt>

        {owner === null ? (
          <Loader />
        ) : !owner ? (
          <Card>
            <Txt v="small">Enter your owner code to unlock moderation on this account.</Txt>
            <TextInput
              value={code}
              onChangeText={(v) => {
                setCode(v);
                setCodeErr(false);
              }}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              placeholderTextColor={colors.textFaint}
              autoCapitalize="characters"
              autoCorrect={false}
              style={styles.input}
            />
            {codeErr && (
              <Txt v="small" style={{ color: colors.danger, marginTop: space.sm }}>
                That code is not right.
              </Txt>
            )}
            <GoldButton label="Unlock" onPress={unlock} loading={busy} style={{ marginTop: space.md }} />
          </Card>
        ) : (
          <>
            <Row gap={space.sm} style={{ marginBottom: space.md }}>
              {(['reported', 'latest'] as const).map((v) => (
                <Pressable
                  key={v}
                  onPress={() => {
                    setList(null);
                    setView(v);
                  }}
                  style={[styles.tab, view === v && styles.tabActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: view === v }}
                >
                  <Txt v="small" style={{ color: view === v ? colors.bgDeep : colors.text }}>
                    {v === 'reported' ? 'Reported' : 'Latest posts'}
                  </Txt>
                </Pressable>
              ))}
            </Row>

            {list === null ? (
              <Loader />
            ) : list.length === 0 ? (
              <Txt v="small" center style={{ color: colors.textFaint, marginTop: space.lg }}>
                {view === 'reported' ? 'Nothing reported. Alhamdulillah.' : 'No posts yet.'}
              </Txt>
            ) : (
              list.map((n) => <Item key={n.id} n={n} onHide={setHidden} onBan={ban} />)
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Item({
  n,
  onHide,
  onBan,
}: {
  n: OwnerNeed;
  onHide: (n: OwnerNeed, hidden: boolean) => void;
  onBan: (n: OwnerNeed) => void;
}) {
  const name = n.kind === 'janazah' && n.deceased_name ? n.deceased_name : n.first_name || 'Anonymous';
  return (
    <Card style={{ marginBottom: space.md, opacity: n.hidden ? 0.75 : 1 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={8} style={{ flex: 1, minWidth: 0 }}>
          <Txt style={{ fontSize: 18, lineHeight: 22 }}>{countryFlag(n.country)}</Txt>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt numberOfLines={1} style={{ fontSize: 15 }}>
              {name}
              {n.kind === 'janazah' ? ' · janazah' : ''}
              {n.by_owner ? ' · you' : ''}
            </Txt>
            <Txt v="small" numberOfLines={1} style={{ fontSize: 12 }}>
              {countryName(n.country, 'en')} · {timeAgo(n.created_at, 'en')} · {n.author_posts} post{n.author_posts === 1 ? '' : 's'} by this author
            </Txt>
          </View>
        </Row>
        {n.hidden && (
          <View style={styles.badge}>
            <Txt v="small" style={{ fontSize: 11, color: colors.danger }}>Hidden</Txt>
          </View>
        )}
      </Row>

      <Txt selectable style={{ marginTop: space.sm, fontSize: 15, lineHeight: 22 }}>
        {n.body}
      </Txt>
      {n.answered_note ? (
        <Txt v="small" selectable style={{ marginTop: 6, fontStyle: 'italic' }}>
          Thank-you note: {n.answered_note}
        </Txt>
      ) : null}
      {n.report_count > 0 && (
        <Row gap={6} style={{ marginTop: space.sm }}>
          <Ionicons name="flag" size={13} color={colors.danger} />
          <Txt v="small" style={{ color: colors.danger, fontSize: 12 }}>
            {n.report_count} report{n.report_count === 1 ? '' : 's'}
            {n.reasons ? `: ${n.reasons.replace(/_/g, ' ')}` : ''}
          </Txt>
        </Row>
      )}

      <Row gap={space.sm} style={{ marginTop: space.md, flexWrap: 'wrap' }}>
        <Pressable onPress={() => onHide(n, !n.hidden)} style={styles.btn} accessibilityRole="button">
          <Row gap={6}>
            <Ionicons name={n.hidden ? 'eye-outline' : 'eye-off-outline'} size={14} color={colors.gold} />
            <Txt v="small" style={{ color: colors.goldBright }}>{n.hidden ? 'Restore' : 'Hide'}</Txt>
          </Row>
        </Pressable>
        {!n.by_owner && (
          <Pressable onPress={() => onBan(n)} style={[styles.btn, { borderColor: colors.danger }]} accessibilityRole="button">
            <Row gap={6}>
              <Ionicons name="ban-outline" size={14} color={colors.danger} />
              <Txt v="small" style={{ color: colors.danger }}>Ban author</Txt>
            </Row>
          </Pressable>
        )}
      </Row>
    </Card>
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
    fontSize: 18,
    letterSpacing: 2,
    textAlign: 'center',
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong },
  tabActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.danger },
});
