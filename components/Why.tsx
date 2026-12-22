'use client';

import { useRef } from 'react';
import { factOf, FACTS, type Fact } from '@/lib/facts';

const Body = ({ fact }: { fact: Fact }) => (
  <>
    <p>{fact.text}</p>
    <p className="note">{fact.note}</p>
    <a href={fact.url} target="_blank" rel="noopener noreferrer">{fact.source}<span className="sr"> 논문 새 창으로 보기</span><span aria-hidden="true">{"\u00a0↗"}</span></a>
  </>
);

/** 물이 좋은 이유를 모두 보여주는 창과 그것을 여는 버튼 */
export function AllFacts({ className }: { className: string }) {
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => box.current?.showModal()}>물이 좋은 이유 모두 보기</button>
      <dialog ref={box} className="why" aria-labelledby="why-title" onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
        <div>
          <header><h2 id="why-title">물이 좋은 이유 {FACTS.length}가지</h2><button type="button" className="sq" aria-label="닫기" onClick={() => box.current?.close()}>×</button></header>
          <ol>{FACTS.map((f) => <li key={f.url}><h3>{f.title}</h3><Body fact={f} /></li>)}</ol>
          <p className="fine">논문의 결과를 쉽게 줄여 옮긴 것이고 의학적 조언은 아니에요. 임신 중이거나 신장·심장 질환이 있다면 마시는 양을 의사와 정하세요.</p>
        </div>
      </dialog>
    </>
  );
}

/** 도장을 받은 날의 물 이야기 */
export function DayFact({ day }: { day: string }) {
  const fact = factOf(day);
  return (
    <article className="fact">
      <small>물이 좋은 이유</small>
      <h2>{fact.title}</h2>
      <Body fact={fact} />
    </article>
  );
}
