import { dayIn, isFull, nextStamp, owned, total, type Log } from '@/lib/record';
import { stampOf, type StampId } from '@/lib/stamps';
import { StampArt } from './art';
import { PopText } from './PopText';

type Props = {
  log: Log; today: string;
  /** 방금 새로 얻은 도장 이름 */
  won: string | null;
  /** 오늘 도장을 방금 찍었는지. seals가 바뀌면 찍는 움직임을 다시 한다 */
  fresh: boolean; seals: number;
  seal: React.Ref<SVGSVGElement>;
  onSip: (n: number) => void; onCalendar: () => void; onStamp: (id: StampId) => void;
};

export function Drink({ log, today, won, fresh, seals, seal, onSip, onCalendar, onStamp }: Props) {
  const d = dayIn(log, today), full = isFull(d), mine = owned(log), n = total(log), next = nextStamp(log);
  return (
    <section className="col" id="drink">
      <h1>물오름</h1>
      <p>물병을 다 채우면 오늘 달력에 도장이 찍혀요.</p>
      <div className="row">
        <button type="button" className="main big" data-fx={full ? undefined : 'splash'} onClick={() => (full ? onCalendar() : onSip(1))}>
          <PopText>{full ? '달력 보기' : '물 한 잔 마시기'}</PopText>
        </button>
        <button type="button" className="line" disabled={!d.c} onClick={() => onSip(-1)}>한 잔 빼기</button>
      </div>
      <div id="today">
        {full && <StampArt key={seals} ref={seal} stamp={stampOf(d.s).id} className={fresh ? 'fresh' : undefined} width={84} height={84} role="img" aria-label={`${stampOf(d.s).name} 도장`} />}
        <div aria-live="polite">
          <span id="status">
            {full ? '오늘 목표를 다 채워서 도장이 찍혔어요' : <>오늘 <b><PopText>{String(d.c)}</PopText></b>잔, 목표까지 <b><PopText>{String(d.g - d.c)}</PopText></b>잔</>}
          </span>
          {won && <span id="won"><PopText>{`${won} 도장을 새로 얻었어요!`}</PopText></span>}
        </div>
      </div>
      {full && mine.length > 1 && (
        <div id="choose">
          <b>오늘은 어떤 도장을 찍을까요?</b>
          <div className="row">
            {mine.map((s) => (
              <button key={s.id} type="button" aria-label={`${s.name} 도장`} aria-pressed={s.id === d.s} onClick={() => onStamp(s.id)}>
                <StampArt stamp={s.id} width={46} height={46} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
      {next && (
        <div id="nextup">
          <span>{next.name} 도장까지 {next.need - n}개 남았어요</span>
          <i><b style={{ width: `${(n / next.need) * 100}%` }} /></i>
        </div>
      )}
    </section>
  );
}
