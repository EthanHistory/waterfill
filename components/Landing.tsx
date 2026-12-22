import type { ReactNode } from 'react';
import { Logo } from './art';
import { Bottle } from './Bottle';

/** 로그인하기 전의 첫 화면. children은 로그인 버튼이다. */
export function Landing({ children }: { children: ReactNode }) {
  return (
    <>
      <header><Logo beat={0} /></header>
      <main id="tank">
        <section className="col" id="drink">
          <h1>물오름</h1>
          <p>물 한 잔 마실 때마다 물병이 차오르고, 다 채운 날에는 달력에 도장이 찍혀요.</p>
          {children}
        </section>
        <Bottle cups={5} goal={8} />
      </main>
    </>
  );
}
