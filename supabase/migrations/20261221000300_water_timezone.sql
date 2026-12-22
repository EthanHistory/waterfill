-- 물오름: 하루가 바뀌는 시간대를 회원마다 저장한다. 비어 있으면 쓰는 기기의 시간대를 따른다.
-- 20261221000200_water_steps.sql 다음에 실행한다. 여러 번 실행해도 안전하다.

alter table public.water_members add column if not exists tz text;  -- IANA 이름, 예: Asia/Seoul

notify pgrst, 'reload schema';
