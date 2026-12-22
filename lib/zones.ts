/** 자주 쓰는 도시. 나머지는 브라우저가 아는 모든 시간대에서 고른다. */
const CITIES: Record<string, string> = {
  'Asia/Seoul': '서울', 'Asia/Tokyo': '도쿄', 'Asia/Shanghai': '베이징, 상하이', 'Asia/Hong_Kong': '홍콩', 'Asia/Taipei': '타이베이', 'Asia/Singapore': '싱가포르',
  'Asia/Manila': '마닐라', 'Asia/Ho_Chi_Minh': '호찌민', 'Asia/Bangkok': '방콕', 'Asia/Jakarta': '자카르타', 'Asia/Kolkata': '뉴델리, 뭄바이', 'Asia/Dubai': '두바이',
  'Europe/Moscow': '모스크바', 'Europe/Istanbul': '이스탄불', 'Europe/Berlin': '베를린', 'Europe/Paris': '파리', 'Europe/Madrid': '마드리드', 'Europe/Rome': '로마', 'Europe/London': '런던',
  'America/Sao_Paulo': '상파울루', 'America/New_York': '뉴욕, 토론토', 'America/Chicago': '시카고', 'America/Denver': '덴버', 'America/Los_Angeles': '로스앤젤레스, 밴쿠버', 'America/Anchorage': '앵커리지',
  'Pacific/Honolulu': '호놀룰루', 'Australia/Perth': '퍼스', 'Australia/Sydney': '시드니', 'Pacific/Auckland': '오클랜드',
};

export function isZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
}
export const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul';

/** 지금 UTC와 몇 분 차이인지. 서머타임이 있는 곳은 때마다 다르다. */
function offset(tz: string, at: number) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(at / 1000) * 1000) / 60_000);
}
type Zone = { id: string; label: string };
export function zoneList(chosen: string): { near: Zone[]; all: Zone[] } {
  const now = Date.now();
  const make = (ids: string[], name: (id: string) => string) => ids.map((id) => ({ id, at: offset(id, now) })).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).map(({ id, at }) => {
    const m = Math.abs(at), gmt = `GMT${at < 0 ? '−' : '+'}${Math.floor(m / 60)}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''}`;
    return { id, label: `${name(id)} (${gmt})` };
  });
  const every = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  const rest = [...new Set([...every, chosen])].filter((id) => !(id in CITIES));
  return { near: make(Object.keys(CITIES), (id) => CITIES[id]), all: make(rest, (id) => id.replace(/_/g, ' ')) };
}
