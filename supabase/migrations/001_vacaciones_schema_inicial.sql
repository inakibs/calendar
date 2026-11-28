-- Ya aplicada en el proyecto Calendar (slseymwmsjolnhbxmzvh). Se conserva aquí como referencia.
create table public.app_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  doc text not null check (doc in ('calendars','catalog','log','meta','periods','permits','years','backup')),
  data jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, doc)
);
create index app_docs_user_idx on public.app_docs (user_id);
create or replace function public.touch_app_docs() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); new.version := old.version + 1; return new; end $$;
create trigger app_docs_touch before update on public.app_docs for each row execute function public.touch_app_docs();
alter table public.app_docs enable row level security;
create policy "app_docs select propios" on public.app_docs for select to authenticated using ((select auth.uid()) = user_id);
create policy "app_docs insert propios" on public.app_docs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "app_docs update propios" on public.app_docs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "app_docs delete propios" on public.app_docs for delete to authenticated using ((select auth.uid()) = user_id);
create table public.keepalive (id int primary key, note text not null default 'ok');
insert into public.keepalive values (1, 'ok');
alter table public.keepalive enable row level security;
create policy "keepalive lectura publica" on public.keepalive for select to anon, authenticated using (true);
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
