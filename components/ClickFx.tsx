'use client';

import { useEffect } from 'react';
import { ripple, splash } from '@/lib/splash';

/** 모든 버튼과 링크에 잔물결. data-fx="splash"면 물방울 왕관, "none"이면 쉰다. */
export function ClickFx() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>('button, a');
      if (!el || el.closest('[data-fx="none"], [class*="cl-"]')) return; // cl-: Clerk의 로그인 창
      // 키보드로 누르면 좌표가 없다
      const at = e.detail === 0 ? el : { x: e.clientX, y: e.clientY };
      if (el.dataset.fx === 'splash') splash(at); else ripple(at);
    };
    // 누른 버튼이 새로 그려지기 전에 자리를 알아야 해서 capture로 듣는다
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
