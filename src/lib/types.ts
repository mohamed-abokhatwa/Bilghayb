export type Category =
  | 'health'
  | 'rizq'
  | 'marriage'
  | 'children'
  | 'exams'
  | 'grief'
  | 'guidance'
  | 'debt'
  | 'family'
  | 'other';

export const CATEGORIES: Category[] = [
  'health',
  'rizq',
  'marriage',
  'children',
  'exams',
  'grief',
  'guidance',
  'debt',
  'family',
  'other',
];

export type NeedKind = 'need' | 'janazah';

export interface Need {
  id: string;
  kind: NeedKind;
  firstName: string | null; // null = anonymous ("a sister" / "a brother")
  gender: 'f' | 'm' | null;
  country: string; // ISO-3166 alpha-2
  category: Category;
  body: string;
  /** Language the need is written in (app language code). */
  lang: string;
  deceasedName?: string | null;
  createdAt: string;
  prayedCount: number;
  status: 'open' | 'answered';
  answeredNote?: string | null;
  answeredAt?: string | null;
  isMine?: boolean;
}

export interface Today {
  day: string; // YYYY-MM-DD
  need: Need | null;
  prayed: boolean;
}

export interface Stats {
  prayedForMeWeek: number;
  prayedForMeTotal: number;
  countriesWeek: string[];
  myPrayersTotal: number;
  streak: number;
}

/** A post as the owner sees it on the moderator screen. */
export interface OwnerNeed {
  id: string;
  kind: 'need' | 'janazah';
  body: string;
  answered_note: string | null;
  first_name: string | null;
  deceased_name: string | null;
  country: string;
  lang: string;
  status: 'open' | 'answered';
  hidden: boolean;
  report_count: number;
  prayed_count: number;
  created_at: string;
  reasons: string | null;
  last_report: string | null;
  author_posts: number;
  by_owner: boolean | null;
}

export interface CommunityStats {
  members: number;
  countries: number;
  topCountries: { code: string; n: number }[];
  duasTotal: number;
  duasToday: number;
  prayingToday: number;
  answered: number;
  waiting: number;
}

export interface PilgrimTrip {
  id: string;
  kind: 'umrah' | 'hajj';
  startsOn: string;
  endsOn: string;
  carrying: Need[];
}

export interface NewNeedInput {
  kind: NeedKind;
  firstName: string | null;
  gender: 'f' | 'm' | null;
  country: string;
  category: Category;
  body: string;
  deceasedName?: string | null;
  sendWithPilgrims: boolean;
}

export type SubmitResult =
  | { ok: true; need: Need; selfHarm?: boolean }
  | { ok: false; reason: 'contact' | 'money' | 'link' | 'abuse' | 'too_short' | 'too_long' | 'rate' | 'network' };

export type ReportReason = 'spam' | 'money' | 'inappropriate' | 'personal_info' | 'other';
