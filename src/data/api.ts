import type { Locale } from '../lib/i18n';
import type {
  Need,
  NewNeedInput,
  PilgrimTrip,
  ReportReason,
  CommunityStats,
  OwnerNeed,
  Stats,
  SubmitResult,
  Today,
} from '../lib/types';

export interface Profile {
  firstName: string | null;
  gender: 'f' | 'm' | null;
  country: string;
  locale: Locale;
}

/** Server-only profile fields: push token, time zone and which pushes the user wants. */
export interface ProfileExtras {
  pushToken?: string | null;
  tz?: string;
  notifMorning?: boolean;
  notifSpecial?: boolean;
  notifPrayed?: boolean;
}

export interface Api {
  readonly mode: 'demo' | 'live';
  init(profile: Profile): Promise<void>;
  updateProfile(profile: Partial<Profile> & ProfileExtras): Promise<void>;

  getToday(): Promise<Today>;
  markPrayed(needId: string): Promise<void>;
  getStats(): Promise<Stats>;
  /** Totals for the whole community (members, countries, duas). */
  communityStats(): Promise<CommunityStats>;
  /** More open needs to pray for once today's person is done (never today's person, own or prayed ones). */
  morePeople(limit?: number): Promise<Need[]>;

  submitNeed(input: NewNeedInput): Promise<SubmitResult>;
  myNeeds(): Promise<Need[]>;
  markAnswered(needId: string, note: string | null): Promise<void>;

  answeredWall(before?: string): Promise<Need[]>;

  janazahList(): Promise<(Need & { prayedByMe: boolean })[]>;
  prayJanazah(needId: string): Promise<void>;

  activeTrip(): Promise<PilgrimTrip | null>;
  startTrip(kind: 'umrah' | 'hajj', startsOn: string, endsOn: string): Promise<PilgrimTrip>;
  markTripRead(tripId: string): Promise<void>;
  endTrip(tripId: string): Promise<void>;

  report(needId: string, reason: ReportReason): Promise<void>;
  /** Hide everything from the author of this need (they are never revealed). */
  block(needId: string): Promise<void>;
  deleteAccount(): Promise<void>;

  /** Owner (moderator) tools. Only work on the owner's account. */
  amIOwner(): Promise<boolean>;
  claimOwner(code: string): Promise<boolean>;
  ownerNeeds(view: 'reported' | 'latest'): Promise<OwnerNeed[]>;
  ownerSetHidden(needId: string, hidden: boolean): Promise<void>;
  ownerBan(needId: string): Promise<void>;

  /** Creates (or replaces) this account's recovery code and returns it. */
  createRecoveryCode(): Promise<string>;
  /** Signs in to the account that owns this code. Returns its profile, or null if the code is wrong. */
  restoreAccount(code: string): Promise<Profile | null>;
}

export function localDay(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
