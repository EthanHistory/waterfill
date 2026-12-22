import type { StampId } from '@/lib/stamps';

const icon = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
export const DropIcon = () => <svg {...icon}><path d="M12 3.500C15.500 8 18.500 11 18.500 14.500A6.500 6.500 0 0 1 5.500 14.500C5.500 11 8.500 8 12 3.500Z" /></svg>;
export const CalendarIcon = () => <svg {...icon}><rect x="3.500" y="5" width="17" height="15.500" rx="3" /><path d="M3.500 10h17M8 3v4M16 3v4" /></svg>;
export const StampIcon = () => <svg {...icon}><path d="M5 20.500h14M5.500 16.500h13v-1.500a2 2 0 0 0-2-2h-2.300C13.500 11 15.500 9 15.500 6.800a3.500 3.500 0 0 0-7 0C8.500 9 10.500 11 9.800 13H7.500a2 2 0 0 0-2 2Z" /></svg>;
export const ArrowIcon = ({ back = false }) => (
  <svg width="18" height="18" aria-hidden="true"><path d={back ? 'M11 3L5 9L11 15' : 'M7 3L13 9L7 15'} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** beat가 바뀔 때마다 통통 튄다. */
export const Logo = ({ beat }: { beat: number }) => (
  <svg key={beat} id="logo" className={beat ? 'lift' : undefined} width="40" height="40" viewBox="0 0 64 64" role="img" aria-label="물오름">
    <rect x="8" y="8" width="48" height="48" rx="9" fill="#fff" />
    <path d="M8 32C18 26 24 26 32 32S48 38 56 32V56H8Z" fill="#1238d6" />
    <rect x="8" y="8" width="48" height="48" rx="9" fill="none" stroke="#1238d6" strokeWidth="8" />
  </svg>
);

/** 첫 화면이 아닌 곳에서 왼쪽 위에 두는 마크와 이름. 누르면 물 마시기 화면으로 간다 */
export const Brand = ({ beat, onHome }: { beat: number; onHome: () => void }) => <a className="brand" href="#drink" aria-label="물오름, 메인으로" onClick={onHome}><Logo beat={beat} /><span aria-hidden="true">물오름</span></a>;

type ArtProps = React.SVGProps<SVGSVGElement>;
export const StampArt = ({ stamp, ...rest }: ArtProps & { stamp: StampId }) => <svg {...rest}><use href={`#stamp-${stamp}`} /></svg>;
export const Cup = ({ full, ...rest }: ArtProps & { full: boolean }) => <svg width="32" height="32" {...rest}><use href={full ? '#cup-on' : '#cup-off'} /></svg>;
