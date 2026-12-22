import { useMemo } from 'react';
import { useNow } from '@/lib/clock';
import { BASE, CUP, liters, type Sex } from '@/lib/record';
import { zoneList } from '@/lib/zones';
import { Goal } from './Goal';

export type Draft = { goal: number; sex: Sex; tz: string };
type Props = { draft: Draft; onDraft: (draft: Draft) => void; onBegin: () => void };

/** 처음 왔을 때, 그리고 목표를 다시 정할 때의 화면 */
export function Start({ draft, onDraft, onBegin }: Props) {
  const zones = useMemo(() => zoneList(draft.tz), [draft.tz]), now = useNow();
  const clock = new Intl.DateTimeFormat('ko-KR', { timeZone: draft.tz, month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(now);
  return (
    <section className="col" id="start">
      <div style={{ display: 'grid', gap: 10 }}>
        <h1>하루에 얼마나 마실까요?</h1>
        <p style={{ fontSize: 18 }}>성별에 맞춰 하루 목표를 정해드려요.</p>
      </div>
      <div className="sexes">
        {([['f', '여자'], ['m', '남자']] as const).map(([sex, label]) => (
          <button key={sex} type="button" aria-pressed={draft.sex === sex} onClick={() => onDraft({ ...draft, sex, goal: BASE[sex] })}>
            <b>{label}</b><span><strong>{liters(BASE[sex])}</strong>{BASE[sex] / CUP}잔</span>
          </button>
        ))}
      </div>
      <Goal goal={draft.goal} onChange={(goal) => onDraft({ ...draft, goal })} />
      <div className="zone">
        <label htmlFor="tz">시간대</label>
        <select id="tz" value={draft.tz} aria-describedby="tz-now" onChange={(e) => onDraft({ ...draft, tz: e.target.value })}>
          <optgroup label="자주 쓰는 도시">{zones.near.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}</optgroup>
          <optgroup label="모든 시간대">{zones.all.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}</optgroup>
        </select>
        <p id="tz-now" className="fine">그곳은 지금 {clock}이에요. 자정마다 새 물병으로 바뀌어요.</p>
      </div>
      <button type="button" className="main big" onClick={onBegin}>이 목표로 시작하기</button>
      <p className="fine">한 잔은 200ml예요. 유럽식품안전청(EFSA)의 하루 수분 충분섭취량(여성 2.0L, 남성 2.5L)에서 음식으로 먹는 약 20%를 뺀 양입니다. 임신 중이거나 신장·심장 질환이 있다면 의사와 목표를 정하세요.</p>
    </section>
  );
}
