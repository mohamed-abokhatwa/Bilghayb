import * as StoreReview from 'expo-store-review';
import { Linking, Platform } from 'react-native';

const DAY = 24 * 60 * 60 * 1000;
// Ask after a few real prayers, at most 3 times, never more than once every 4 months.
const AFTER_PRAYERS = [3, 15, 50];
const GAP = 120 * DAY;

/**
 * Shows the store's own rating sheet at a good moment: right after a dua, once the user has made a few.
 * The store may still decide not to show it; that is fine.
 */
export async function maybeAskForReview(
  prayersMade: number,
  prefs: { reviewAskedAt: number | null; reviewAsks: number },
  save: (p: { reviewAskedAt: number; reviewAsks: number }) => void,
) {
  if (Platform.OS === 'web') return;
  if (prefs.reviewAsks >= AFTER_PRAYERS.length) return;
  if (prayersMade < AFTER_PRAYERS[prefs.reviewAsks]) return;
  if (prefs.reviewAskedAt && Date.now() - prefs.reviewAskedAt < GAP) return;
  try {
    if (!(await StoreReview.isAvailableAsync()) || !(await StoreReview.hasAction())) return;
    save({ reviewAskedAt: Date.now(), reviewAsks: prefs.reviewAsks + 1 });
    // Let the "and for you the same" moment land first.
    setTimeout(() => StoreReview.requestReview().catch(() => {}), 2500);
  } catch {
    // never block the prayer flow
  }
}

/** Opens the app's store page (the "Rate Bil-Ghayb" row in Me). */
export async function openStorePage() {
  const url =
    Platform.OS === 'ios'
      ? 'https://apps.apple.com/app/id6831574006?action=write-review'
      : 'https://play.google.com/store/apps/details?id=com.abokhatwa.bilghayb';
  await Linking.openURL(url).catch(() => {});
}
