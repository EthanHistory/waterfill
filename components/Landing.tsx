import type { ReactNode } from 'react';
import { Logo } from './art';
import { Bottle } from './Bottle';

/** 로그인하기 전의 첫 화면. children은 로그인 버튼이다. */
export function Landing({ children }: { children: ReactNode }) {
  return (
    <>
      <header><Logo beat={0} /></header>
      <main id="tank">
        <section className="col" id="hero">
          <h1>물오름</h1>
          <p>물 마실 때마다 물병을 채우고, 다 채운 날에는 도장을 받아요.</p>
          {children}
        </section>
        <Bottle hero ml={1000} goal={1600} />
      </main>
    </>
  );
}
