export type StampId = 'black' | 'orange' | 'turtle' | 'whale';
export type Stamp = { id: StampId; name: string; need: number };

/** 도장: 모은 개수가 need에 이르면 도장함에 들어온다 */
export const STAMPS: Stamp[] = [
  { id: 'black', name: '검은 열대어', need: 0 },
  { id: 'orange', name: '주황 열대어', need: 7 },
  { id: 'turtle', name: '거북', need: 30 },
  { id: 'whale', name: '고래', need: 180 },
];
export const stampOf = (id: unknown): Stamp => STAMPS.find((s) => s.id === id) ?? STAMPS[0];
