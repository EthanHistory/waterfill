-- 물오름: 회원별 목표와 날마다 마신 잔.
-- 로그인은 Clerk가 맡고, DB는 서버가 secret key로만 읽고 쓴다 (RLS를 켜고 정책은 두지 않아 공개 키로는 접근할 수 없다).
-- 여러 번 실행해도 안전하다. 이름이 water_ 로 시작해서 다른 프로젝트의 테이블과 같은 DB에 두어도 겹치지 않는다.

create table if not exists public.water_members (
  id text primary key,                -- Clerk user id
  goal smallint not null check (goal between 3 and 12),
  sex text not null check (sex in ('f', 'm')),
  stamp text not null,                -- 쓰고 있는 도장 (lib/stamps.ts)
  created_at timestamptz not null default now()
);

create table if not exists public.water_days (
  user_id text not null references public.water_members (id) on delete cascade,
  day date not null,                  -- 사용자 기기의 날짜
  cups smallint not null,
  goal smallint not null check (goal between 3 and 12),   -- 그날의 목표
  stamp text,                         -- 다 마신 날에만 있다
  created_at timestamptz not null default now(),
  primary key (user_id, day),
  check (cups between 0 and goal),
  check ((cups = goal) = (stamp is not null))
);

alter table public.water_members enable row level security;
alter table public.water_days enable row level security;

revoke all on public.water_members, public.water_days from anon, authenticated;
grant select, insert, update, delete on public.water_members, public.water_days to service_role;
