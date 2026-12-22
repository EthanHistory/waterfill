-- 물오름: 잔 대신 ml로 기록하고, 뚜껑을 땄는지와 받은 도장을 따로 둔다.
-- 20261221000100_water.sql 다음에 실행한다. 여러 번 실행해도 안전하고, 이미 쌓인 기록은 한 잔을 200ml로 바꿔 옮긴다.

do $$
declare c record;
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'water_days' and column_name = 'cups') then
    -- 잔 기준의 검사를 걷어낸다
    for c in select conname from pg_constraint where conrelid = 'public.water_days'::regclass and contype = 'c' loop
      execute format('alter table public.water_days drop constraint %I', c.conname);
    end loop;
    alter table public.water_members drop constraint if exists water_members_goal_check;

    alter table public.water_days rename column cups to ml;
    alter table public.water_days add column opened boolean not null default false;
    update public.water_days set ml = ml * 200, goal = goal * 200, opened = ml > 0;
    update public.water_members set goal = goal * 200;

    alter table public.water_members add constraint water_members_goal_check check (goal between 600 and 2400);
    alter table public.water_days
      add constraint water_days_goal_check check (goal between 600 and 2400),
      add constraint water_days_ml_check check (ml between 0 and goal),
      add constraint water_days_opened_check check (opened or ml = 0),      -- 뚜껑을 따야 물을 채운다
      add constraint water_days_stamp_check check (stamp is null or ml = goal); -- 다 채워야 도장을 받는다
  end if;
end $$;

notify pgrst, 'reload schema';
