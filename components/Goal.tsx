import { CUP, liters, MAX, MIN } from '@/lib/record';
import { PopText } from './PopText';

export function Goal({ goal, onChange }: { goal: number; onChange: (goal: number) => void }) {
  return (
    <div className="goal">
      <span>하루 목표</span>
      <div>
        <button type="button" className="sq" aria-label="목표 한 잔 줄이기" disabled={goal <= MIN} onClick={() => onChange(goal - CUP)}>−</button>
        <output><PopText>{`${liters(goal)} (${goal / CUP}잔)`}</PopText></output>
        <button type="button" className="sq" aria-label="목표 한 잔 늘리기" disabled={goal >= MAX} onClick={() => onChange(goal + CUP)}>+</button>
      </div>
    </div>
  );
}
