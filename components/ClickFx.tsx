'use client';

import { useEffect } from 'react';
import { burst } from '@/lib/burst';

/** 모든 버튼과 링크에 작은 터짐. data-fx="none"이면 쉬고, 숫자면 그 크기로 가운데에서 터진다. */
export function ClickFx() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>('button, a');
      if (!el || el.closest('[data-fx="none"], [class*="cl-"]')) return; // cl-: Clerk의 로그인 창
      const size = Number(el.dataset.fx) || 26;
      // 키보드로 누르면 좌표가 없다
      burst(e.detail === 0 || size > 26 ? el : { x: e.clientX, y: e.clientY }, { size });
    };
    // 누른 버튼이 새로 그려지기 전에 자리를 알아야 해서 capture로 듣는다
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
