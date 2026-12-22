'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="col">
      <h1>잠깐 쉬는 중이에요</h1>
      <p>기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
      <button type="button" className="main big" onClick={reset}>다시 불러오기</button>
    </main>
  );
}
