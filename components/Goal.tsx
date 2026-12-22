import { MAX, MIN } from '@/lib/record';
import { PopText } from './PopText';

export function Goal({ goal, onChange }: { goal: number; onChange: (goal: number) => void }) {
  return (
    <div className="goal">
      <span>하루 목표</span>
      <div>
        <button type="button" className="sq" aria-label="목표 한 잔 줄이기" disabled={goal <= MIN} onClick={() => onChange(goal - 1)}>−</button>
        <output><PopText>{`${goal}잔 (${(goal * 0.2).toFixed(1)}L)`}</PopText></output>
        <button type="button" className="sq" aria-label="목표 한 잔 늘리기" disabled={goal >= MAX} onClick={() => onChange(goal + 1)}>+</button>
      </div>
    </div>
  );
}
