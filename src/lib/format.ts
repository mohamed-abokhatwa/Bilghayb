/** 12,345 — grouped with Western digits so numbers look the same in every language. */
export function num(n: number | null | undefined) {
  const v = Math.max(0, Math.round(n ?? 0));
  return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Hours and minutes until the next local midnight, when a new daily person is picked. */
export function untilMidnight(now = new Date()) {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const mins = Math.max(1, Math.ceil((next.getTime() - now.getTime()) / 60000));
  return { h: Math.floor(mins / 60), m: mins % 60 };
}
