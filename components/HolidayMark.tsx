import type { ReactNode } from 'react';
import type { HolidayIcon } from '@/lib/holidays';

const B = '#1238d6', R = '#e0333f', Y = '#ffc53d', G = '#1a9a55', K = '#071b6b';
const line = (d: string, stroke = K, width = 3) => <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;

/** 태극기의 괘: 건(왼쪽 위), 감(오른쪽 위), 이(왼쪽 아래), 곤(오른쪽 아래). 1은 이어진 막대, 0은 끊어진 막대 */
const trigram = (x: number, y: number, bars: number[]) => (
  <path transform={`translate(${24 + x * 12.6} ${24 + y * 8.4}) rotate(${x * y * 33.7})`} stroke="#111" strokeWidth="1.3" fill="none"
    d={bars.map((solid, i) => { const at = (i - 1) * 2; return solid ? `M${at}-3V3` : `M${at}-3V-.5M${at} .5V3`; }).join('')} />
);

const ART: Record<HolidayIcon, ReactNode> = {
  sunrise: <><path d="M10 34a14 14 0 0 1 28 0Z" fill={R} />{line('M24 8v6M9 15l4 4M39 15l-4 4', Y, 4)}{line('M4 35q5-4 10 0t10 0 10 0 10 0M10 42q4-3 7 0t7 0 7 0 7 0', B)}</>,
  pouch: <><path d="M17 17C5 24 5 43 24 43S43 24 31 17Z" fill={R} /><path d="M14 8l5 4 5-5 5 5 5-4-3 10H17Z" fill={R} />{line('M15 18h18', Y, 4)}{line('M33 19q5 3 3 9', Y)}<circle cx="24" cy="31" r="6" fill={Y} /></>,
  flag: <><rect x="2.5" y="9" width="43" height="30" rx="2.5" fill="#fff" stroke={K} strokeWidth="1.8" /><g transform="rotate(33.7 24 24)"><path d="M16 24a8 8 0 0 1 16 0Z" fill="#cd2e3a" /><path d="M16 24a8 8 0 0 0 16 0Z" fill="#0047a0" /><circle cx="20" cy="24" r="4" fill="#cd2e3a" /><circle cx="28" cy="24" r="4" fill="#0047a0" /></g>{trigram(-1, -1, [1, 1, 1])}{trigram(1, -1, [0, 1, 0])}{trigram(-1, 1, [1, 0, 1])}{trigram(1, 1, [0, 0, 0])}</>,
  helmet: <><path d="M8 32a16 16 0 0 1 32 0Z" fill={Y} /><path d="M20 15h8v12h-8Z" fill="#fff3cf" stroke={K} strokeWidth="2" />{line('M5 34h38', K, 5)}{line('M8 31a16 16 0 0 1 32 0', K, 2)}</>,
  balloon: <><ellipse cx="17" cy="16" rx="10" ry="12" fill={R} /><ellipse cx="32" cy="19" rx="9" ry="11" fill={B} />{line('M17 28q2 8 7 15M32 30q-1 7-8 13', K, 2)}{line('M12 13q1-4 4-5M28 16q1-3 3-4', '#fff', 2.5)}</>,
  lantern: <><path d="M12 13h24l5 11-5 11H12L7 24Z" fill="#f0568a" /><path d="M19 13h10l2 11-2 11H19l-2-11Z" fill={Y} />{line('M24 4v9M13 35v7M24 35v9M35 35v7', G)}{line('M11 13h26M11 35h26', K, 2.5)}</>,
  flower: <>{line('M24 24v20M24 38q7-1 9-6', G)}{[0, 45, 90, 135].map((a) => <ellipse key={a} cx="24" cy="18" rx="4.5" ry="14" fill="#fff" stroke={K} strokeWidth="1.8" transform={`rotate(${a} 24 18)`} />)}<circle cx="24" cy="18" r="5.5" fill={Y} stroke={K} strokeWidth="1.8" /></>,
  scale: <>{line('M24 7v33M14 41h20M9 14h30')}<path d="M3 28h14a7 7 0 0 1-14 0ZM31 28h14a7 7 0 0 1-14 0Z" fill={B} />{line('M10 14L4 28M10 14l6 14M38 14l-6 14M38 14l6 14', K, 2)}<circle cx="24" cy="8" r="4" fill={Y} /></>,
  moon: <><circle cx="24" cy="24" r="19" fill={Y} /><path d="M18 23C13 13 15 7 18 8s4 8 4 13h3c0-6 2-13 5-13s4 7-1 15c5 4 5 14-5 14s-12-9-6-14Z" fill="#fff" stroke={K} strokeWidth="1.8" /><circle cx="21" cy="28" r="1.6" fill={K} /><circle cx="27" cy="28" r="1.6" fill={K} /></>,
  hangul: <><rect x="5" y="5" width="38" height="38" rx="8" fill={B} />{line('M14 13h20v9H14v10h20M9 38h30', '#fff', 4)}</>,
  tree: <>{line('M24 36v8', '#8a5a2b', 6)}<path d="M24 7L35 21H30L39 32H9L18 21H13Z" fill={G} stroke={G} strokeWidth="3" strokeLinejoin="round" /><path d="M24 1l2.3 4.7 5.2.7-3.8 3.6.9 5.100L24 12.7 19.4 15.100l.9-5.1-3.8-3.6 5.2-.7Z" fill={Y} /><circle cx="20" cy="22" r="2.3" fill={R} /><circle cx="28" cy="27" r="2.3" fill="#fff" /><circle cx="17" cy="29.5" r="2.3" fill={Y} /></>,
  ballot: <><path d="M15 5h18v20H15Z" fill="#fff" stroke={K} strokeWidth="2" /><path d="M6 22h36v21H6Z" fill={B} />{line('M14 27h20', '#fff')}<circle cx="24" cy="13" r="4.5" fill="none" stroke={R} strokeWidth="2.5" /></>,
};

/** 공휴일 그림. 이름은 옆의 글자나 aria-label이 알려준다. */
export const HolidayMark = ({ icon, className }: { icon: HolidayIcon; className?: string }) => <svg className={className} viewBox="0 0 48 48" aria-hidden="true">{ART[icon]}</svg>;
