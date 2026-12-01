-- Registra inserções feitas pela API, incluindo o user-agent informado pelo navegador.
create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  entity_type text not null,
  entity_id text not null,
  user_agent text
);
alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;

create or replace function public.log_insert_activity() returns trigger
language plpgsql security definer set search_path = public as $$
declare headers jsonb;
begin
  headers := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  insert into public.activity_log (entity_type, entity_id, user_agent)
  values (tg_table_name, new.id::text, left(headers->>'user-agent', 512));
  return new;
end $$;
revoke all on function public.log_insert_activity() from public;
create trigger log_game_insert after insert on public.games for each row execute function public.log_insert_activity();
create trigger log_player_insert after insert on public.players for each row execute function public.log_insert_activity();

create or replace function public.read_activity_log(access_pin text)
returns table (created_at timestamptz, entity_type text, entity_id text, user_agent text)
language plpgsql security definer set search_path = public as $$
begin
  if access_pin is distinct from '777' then raise exception 'PIN inválido'; end if;
  return query select l.created_at, l.entity_type, l.entity_id, l.user_agent from public.activity_log l order by l.created_at desc limit 300;
end $$;
revoke all on function public.read_activity_log(text) from public;
grant execute on function public.read_activity_log(text) to anon, authenticated;
