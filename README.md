# 물오름

물 마시는 습관을 기르는 웹사이트. 한 잔 마실 때마다 물병이 차오르고, 다 채운 날에는 달력에 도장이 찍힌다. Next.js 16 · Clerk 로그인 · Supabase.

## 실행

`.env.example`을 `.env.local`로 복사해 값을 채운 뒤 실행한다.

```sh
npm install
npm run dev
```

- `/` 로그인 후 쓰는 화면
- `/preview` 로그인과 DB 없이 화면을 보는 곳. 개발 모드에서만 열리고, `/preview?fail`은 저장이 실패하는 모습이다

배포용은 `npm run build` 뒤 `npm start`, 타입 검사는 `npm run typecheck`.

### Clerk

Clerk에서 앱을 만들고 API keys의 두 값을 `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`에 넣는다.

### Supabase

1. `supabase/migrations`의 SQL을 SQL Editor에서 실행한다. 여러 번 실행해도 괜찮고, 테이블 이름이 `water_`로 시작해서 다른 프로젝트와 같은 DB를 써도 겹치지 않는다.
2. `SUPABASE_URL`(Project URL)과 `SUPABASE_SECRET_KEY`(`sb_secret_`로 시작하는 Secret key)를 넣는다. 이 키는 서버에서만 쓴다. `NEXT_PUBLIC_`을 붙이거나 git에 올리지 않는다.

DB 없이 개발하려면 `DATA_STORE=local`로 둔다. 기록이 이 컴퓨터의 `.data/db.json`에 저장된다. 배포 환경에서는 이 값과 상관없이 항상 Supabase를 쓴다. 바꾼 뒤에는 개발 서버를 껐다 켠다.

## 파일

| 파일 | 역할 |
|---|---|
| `app/` | 페이지, 레이아웃, 전체 스타일(`globals.css`), 아이콘, 매니페스트 |
| `components/App.tsx` | 상태와 화면 전환. 화면은 주소의 `#drink`, `#calendar`, `#stamps`로 정한다 |
| `components/Start.tsx` `Drink.tsx` `Calendar.tsx` `Shelf.tsx` | 목표 정하기, 물 마시기, 달력, 도장함 |
| `components/PressScene.tsx` | 목표를 채웠을 때 3D 도장이 내려와 찍는 장면 |
| `components/StampSprite.tsx` | 도장과 컵 그림(SVG `symbol`) |
| `app/actions.ts` | 기록을 읽고 저장하는 서버 액션. 로그인한 사람의 것만 다룬다 |
| `lib/record.ts` | 기록의 규칙 |
| `lib/sync.ts` | 화면에 먼저 반영하고 서버에 이어서 저장 |
| `lib/account.ts` `lib/store/` | 서버에서 기록을 읽고 쓰는 곳 (Supabase 또는 로컬 파일) |
| `lib/stamps.ts` | 도장 목록과 열리는 개수 |
| `lib/sea.ts` | 3D 물병과 글자로 그린 고래, 열대어, 거북 (WebGL) |
| `lib/handles.ts` | 돌려볼 수 있는 3D 도장 (WebGL) |
| `lib/splash.ts` | 누를 때 나오는 잔물결과 물방울 왕관. 버튼에 `data-fx="splash"`를 주면 왕관이 솟고, `data-fx="none"`을 주면 꺼진다 |
| `design/` | Claude 디자인 캔버스 원본. 참고용이며 사이트 실행에는 쓰지 않는다 |

## 규칙

- 한 잔은 200ml. 기본 목표는 여자 8잔(1.6L), 남자 10잔(2.0L)이고 3~12잔에서 바꿀 수 있다.
- 기본 목표는 유럽식품안전청(EFSA)의 하루 수분 충분섭취량(여성 2.0L, 남성 2.5L)에서 음식으로 먹는 약 20%를 뺀 값이다.
- 도장은 연속 일수가 아니라 모은 개수로 열린다: 검은 열대어 0개, 주황 열대어 7개, 거북 30개, 고래 180개.
- 목표를 바꿔도 지난 날의 도장은 그날의 목표 기준으로 남는다.

## 저장

- 누르면 화면이 먼저 바뀌고 이어서 DB에 저장된다. 실패하면 `localStorage`에 두었다가 15초마다, 그리고 인터넷이 다시 연결될 때 보낸다.
- 다른 기기에서 마신 것은 화면으로 돌아올 때 따라잡는다. 두 기기에서 같은 날을 동시에 바꾸면 나중에 저장한 쪽이 남는다.
- 로그인이 없던 때 이 브라우저에 쌓은 기록(`muloreum.v1`)은 기록이 없는 계정으로 처음 로그인하면 그 계정으로 옮겨진다.
- 날짜는 사용하는 기기의 시간대를 따른다.
