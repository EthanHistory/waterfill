'use client';

import { useEffect, useRef, useState } from 'react';
import { dayIn, favorite, isFull, liters, owned, VESSELS, type Log, type VesselId } from '@/lib/record';
import { stampOf, type StampId } from '@/lib/stamps';
import { vessels, VIEW } from '@/lib/vessels';
import { StampArt } from './art';
import type { Pour } from './Bottle';
import { Countdown } from './Countdown';
import { PopText } from './PopText';
import { AllFacts, DayFact } from './Why';

const STEPS = ['뚜껑 따기', '물 채우기', '도장 받기'];

type Props = {
  log: Log; today: string;
  /** 하루가 바뀌는 시간대. 자정이 되면 onNewDay를 부른다 */
  tz: string; onNewDay: () => void;
  /** 뚜껑을 따거나 붓는 움직임이 끝나기를 기다리는 중 */
  opening: boolean; pour: Pour | null;
  /** 방금 넣어서 아직 뺄 수 있는 물(ml) */
  last: number;
  /** 방금 새로 얻은 도장 이름 */
  won: string | null;
  /** 오늘 도장을 방금 받았는지. seals가 바뀌면 찍는 움직임을 다시 한다 */
  fresh: boolean; seals: number; seal: React.Ref<SVGSVGElement>;
  onOpen: () => void; onPour: (pour: Pour) => void; onUndo: () => void; onStamp: (id: StampId) => void; onCalendar: () => void;
};

/** 3D 그릇 버튼. 올리면 살짝 돌아본다. */
function VesselButton({ id, name, label, disabled, onPick }: { id: VesselId; name: string; label: string; disabled: boolean; onPick: (from: DOMRect) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), turn = useRef({ yaw: 0.35, to: 0.35, raf: 0 });
  const draw = () => vessels().paint(canvas.current!, id, { lean: 0, yaw: turn.current.yaw, lid: true, half: VIEW });
  useEffect(() => {
    const t = turn.current, off = vessels().keep(draw);
    return () => { cancelAnimationFrame(t.raf); off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const look = (to: number) => {
    const t = turn.current;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    t.to = to; cancelAnimationFrame(t.raf);
    const step = () => { t.yaw += (t.to - t.yaw) * 0.14; draw(); if (Math.abs(t.to - t.yaw) > 0.005) t.raf = requestAnimationFrame(step); };
    t.raf = requestAnimationFrame(step);
  };
  return (
    <button type="button" className="vessel" disabled={disabled} aria-label={`${name} ${label} 넣기`}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') look(-0.45); }} onPointerLeave={() => look(0.35)}
      onClick={() => onPick(canvas.current!.getBoundingClientRect())}>
      <canvas ref={canvas} width={300} height={360} />
      <b>{label}</b><span>{name}</span>
    </button>
  );
}

/** 하루의 순서: 뚜껑 따기 → 물 채우기 → 도장 받기 */
export function Drink({ log, today, tz, onNewDay, opening, pour, last, won, fresh, seals, seal, onOpen, onPour, onUndo, onStamp, onCalendar }: Props) {
  const [choosing, setChoosing] = useState(false);
  const d = dayIn(log, today), busy = opening || pour !== null;
  // 붓는 동안에는 아직 붓기 전의 양을 보여준다
  const ml = pour ? d.ml - last : d.ml;
  const step = !d.open || opening ? 0 : !isFull(d) || pour ? 1 : d.stamp ? 3 : 2;
  const mine = owned(log), best = stampOf(favorite(log));

  return (
    <section className="col" id="drink">
      <ol className="steps" aria-label="오늘의 순서">
        {STEPS.map((s, i) => <li key={s} className={i < step ? 'done' : undefined} aria-current={i === step ? 'step' : undefined}><i aria-hidden="true">{i < step ? '✓' : i + 1}</i>{s}</li>)}
      </ol>
      <div className="say" aria-live="polite">
        <h1><PopText>{['오늘의 물병이에요', '얼마나 마셨나요?', '물병을 다 채웠어요!', '오늘 도장을 받았어요'][step]}</PopText></h1>
        {step > 0 && <p id="status"><b><PopText>{String(ml)}</PopText></b><span className="sr"> </span>/ {d.goal}ml</p>}
        {step === 3 && <Countdown tz={tz} onEnd={onNewDay} />}
        {won && <p id="won"><PopText>{`${won} 도장을 새로 얻었어요!`}</PopText></p>}
      </div>

      {step === 0 && (
        <>
          <button type="button" className="main big" disabled={opening} onClick={onOpen}>뚜껑 따기</button>
          <p className="fine">하루에 한 번만 딸 수 있고, 한번 따면 다시 닫을 수 없어요.</p>
        </>
      )}
      {step === 1 && (
        <div className="vessels">
          {VESSELS.map((v) => <VesselButton key={v.id} {...v} disabled={busy} onPick={(from) => onPour({ id: v.id, from })} />)}
        </div>
      )}
      {step === 2 && (
        <div className="claim">
          <div className="split">
            <button type="button" className="best" onClick={() => onStamp(best.id)}>
              <StampArt stamp={best.id} width={64} height={64} aria-hidden="true" />
              <span><small>최애 도장, {best.name}</small>도장 받기</span>
            </button>
            <button type="button" className="other" aria-expanded={choosing} aria-controls="others" onClick={() => setChoosing(!choosing)}>다른<br />도장</button>
          </div>
          {choosing && (
            <div id="others">
              {mine.length > 1
                ? mine.filter((s) => s.id !== best.id).map((s) => (
                  <button key={s.id} type="button" aria-label={`${s.name} 도장 받기`} onClick={() => onStamp(s.id)}><StampArt stamp={s.id} width={56} height={56} aria-hidden="true" /></button>
                ))
                : <p className="fine">아직 다른 도장이 없어요. 도장을 모으면 도장함에 새 도장이 열려요.</p>}
            </div>
          )}
        </div>
      )}
      {(step === 1 || step === 2) && <button type="button" className="line" disabled={busy || !last} onClick={onUndo}>방금 넣은 물 빼기</button>}
      {step === 3 && (
        <div className="row">
          <StampArt key={seals} ref={seal} id="seal" stamp={stampOf(d.stamp).id} className={fresh ? 'fresh' : undefined} width={112} height={112} role="img" aria-label={`${stampOf(d.stamp).name} 도장`} />
          <button type="button" className="main big" onClick={onCalendar}>달력 보기</button>
        </div>
      )}
      {step === 3 && <div className="story" key={`why${seals}`}><DayFact day={today} /><AllFacts className="more" /></div>}
    </section>
  );
}
