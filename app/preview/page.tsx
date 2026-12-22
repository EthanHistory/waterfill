import { notFound } from 'next/navigation';
import { StampSprite } from '@/components/StampSprite';
import { Preview } from './Preview';

/** 로그인과 DB 없이 화면을 보는 곳. 개발 모드에서만 열린다. */
export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ fail?: string }> }) {
  if (process.env.NODE_ENV === 'production') notFound();
  return <><StampSprite /><Preview fail={(await searchParams).fail !== undefined} /></>;
}
