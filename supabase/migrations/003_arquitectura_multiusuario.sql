-- Arquitectura multiusuario: una fila por entidad, aislada por usuario con RLS.
-- Es aditiva: no modifica ni borra public.app_docs. Ver docs/base-de-datos.md.

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to authenticated;

-- ───────────────────────── Conversión segura desde JSON ─────────────────────────
create function app.n(v jsonb) returns numeric language sql immutable set search_path = '' as $$
  select case
    when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric
    when jsonb_typeof(v) = 'string' and (v #>> '{}') ~ '^\s*-?\d+(\.\d+)?\s*$' then (v #>> '{}')::numeric
  end $$;
create function app.b(v jsonb) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'boolean' then (v #>> '{}')::boolean end $$;
create function app.d(v text) returns date language sql stable set search_path = '' as $$
  select nullif(v, '')::date $$;
create function app.iso(v date) returns text language sql stable set search_path = '' as $$
  select to_char(v, 'YYYY-MM-DD') $$;

-- ───────────────────────────────────── Tablas ───────────────────────────────────
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  app_meta jsonb not null default '{}'::jsonb check (jsonb_typeof(app_meta) = 'object'),
  revision bigint not null default 0,          -- sube con cada guardado: detecta cambios desde otro dispositivo
  imported_at timestamptz,                     -- última modificación de app_docs ya copiada
  imported_revision bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.work_years (
  user_id uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
  year integer not null check (year between 1900 and 2200),
  allotted_hours numeric not null default 0,
  carry_hours numeric not null default 0,
  start_date date,
  end_date date,
  gen_method text not null default 'prop' check (gen_method in ('prop','linear')),
  consume_order text not null default 'oldest' check (consume_order in ('oldest','current','manual')),
  carry_expiry date,
  carry_linked boolean,
  issues jsonb not null default '[]'::jsonb,
  excel_ref jsonb,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, year),
  check (end_date >= start_date)
);

create table public.vacation_periods (
  user_id uuid not null default auth.uid(),
  id text not null check (char_length(id) between 1 and 80),
  seq bigint generated always as identity,     -- conserva el orden de alta
  year integer not null,                       -- bolsa de la que descuenta
  start_date date,
  end_date date,
  description text,
  status text not null default 'plan' check (status in ('plan','req','appr','done','cancel')),
  confirmed boolean not null default false,
  hours_mode text not null default 'calc' check (hours_mode in ('calc','fixed','perday')),
  fixed_hours numeric not null default 0,
  per_day_hours numeric,
  tentative boolean not null default false,
  bag text not null default 'auto' check (bag in ('auto','carry','year')),
  source text,
  flag text,
  notes text,
  reference text,
  requested_on date,
  approved_on date,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, year) references public.work_years(user_id, year) on delete cascade deferrable initially deferred,
  check (end_date >= start_date)
);
create index vacation_periods_year_idx on public.vacation_periods (user_id, year);
create index vacation_periods_dates_idx on public.vacation_periods (user_id, start_date, end_date);

create table public.permit_types (
  user_id uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  position integer not null default 0,
  name text not null,
  legal text,
  duration text,
  unit text,
  criterion text,
  url text,
  verified_on date,
  notes text,
  quota_hours numeric,
  extra jsonb not null default '{}'::jsonb,
  primary key (user_id, id)
);

create table public.permits (
  user_id uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  seq bigint generated always as identity,
  type_id text,                                -- sin FK: el catálogo se puede editar sin perder permisos
  type_name text,
  legal_duration text,
  agreed_duration text,
  agreed_n numeric,
  unit text,
  criterion text,
  continuous boolean,
  status text not null default 'plan' check (status in ('plan','req','appr','done','cancel')),
  documents text,
  documents_ok boolean,
  hours numeric,
  notes text,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.permit_segments (
  user_id uuid not null default auth.uid(),
  permit_id text not null,
  position integer not null,
  start_date date,
  end_date date,
  extra jsonb not null default '{}'::jsonb,
  primary key (user_id, permit_id, position),
  foreign key (user_id, permit_id) references public.permits(user_id, id) on delete cascade
);
create index permit_segments_dates_idx on public.permit_segments (user_id, start_date, end_date);

create table public.work_calendars (
  user_id uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
  year integer not null check (year between 1900 and 2200),
  configured boolean not null default false,
  from_image boolean,
  weekday_hours numeric,
  friday_hours numeric,
  eve_hours numeric,
  summer_hours numeric,
  weekend_hours numeric,
  holiday_hours numeric,
  summer_start date,
  summer_end date,
  priority text[],
  extra jsonb not null default '{}'::jsonb,
  rules_extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, year)
);

create table public.holidays (
  user_id uuid not null default auth.uid(),
  year integer not null,
  day date not null,
  position integer not null default 0,
  name text not null default '',
  kind text,
  note text,
  sources text[],
  extra jsonb not null default '{}'::jsonb,
  primary key (user_id, year, day),
  foreign key (user_id, year) references public.work_calendars(user_id, year) on delete cascade,
  check (extract(year from day) = year)
);

create table public.day_exceptions (
  user_id uuid not null default auth.uid(),
  year integer not null,
  day date not null,
  position integer not null default 0,
  hours numeric not null default 0 check (hours between 0 and 24),
  note text,
  extra jsonb not null default '{}'::jsonb,
  primary key (user_id, year, day),
  foreign key (user_id, year) references public.work_calendars(user_id, year) on delete cascade,
  check (extract(year from day) = year)
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
  at timestamptz not null default now(),
  action text not null default '',
  detail text not null default ''
);
create index activity_log_user_idx on public.activity_log (user_id, id desc);

create table public.backups (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  data jsonb not null check (pg_column_size(data) < 5000000)
);
create index backups_user_idx on public.backups (user_id, id desc);

-- Plantillas compartidas (solo lectura). No contienen datos de ningún usuario.
create table public.calendar_templates (
  id text primary key,
  year integer not null,
  region text not null,
  name text not null,
  holidays jsonb not null check (jsonb_typeof(holidays) = 'array'),
  unique (region, year)
);

-- ──────────────────────────────── Seguridad ─────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles','work_years','vacation_periods','permit_types','permits','permit_segments',
                           'work_calendars','holidays','day_exceptions','activity_log','backups','calendar_templates'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['profiles','work_years','vacation_periods','permit_types','permits','permit_segments',
                           'work_calendars','holidays','day_exceptions'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "propios" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- El registro solo crece; se borra únicamente al reimportar o al eliminar la cuenta.
grant select, insert, delete on public.activity_log to authenticated;
create policy "leer propios" on public.activity_log for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear propios" on public.activity_log for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "borrar propios" on public.activity_log for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, delete on public.backups to authenticated;
create policy "leer propios" on public.backups for select to authenticated using ((select auth.uid()) = user_id);
create policy "crear propios" on public.backups for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "borrar propios" on public.backups for delete to authenticated using ((select auth.uid()) = user_id);
grant select on public.calendar_templates to authenticated;
create policy "lectura" on public.calendar_templates for select to authenticated using (true);

-- ──────────────────────────────── Disparadores ──────────────────────────────────
create function app.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['profiles','work_years','vacation_periods','permits','work_calendars'] loop
    execute format('create trigger %I before update on public.%I for each row execute function app.touch()', t || '_touch', t);
  end loop;
end $$;

create function app.prune_backups() returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.backups where user_id = new.user_id and id not in
    (select id from public.backups where user_id = new.user_id order by id desc limit 10);
  return null;
end $$;
create trigger backups_prune after insert on public.backups for each row execute function app.prune_backups();

-- ───────────────────────── Escritura: objeto de la app → filas ──────────────────
create function app.ensure_profile() returns void language sql set search_path = '' as $$
  insert into public.profiles (user_id, full_name, avatar_url)
  values (auth.uid(),
          coalesce(auth.jwt() -> 'user_metadata' ->> 'full_name', auth.jwt() -> 'user_metadata' ->> 'name'),
          auth.jwt() -> 'user_metadata' ->> 'avatar_url')
  on conflict (user_id) do nothing $$;

create function app.put_year(p_year integer, o jsonb) returns void language sql set search_path = '' as $$
  insert into public.work_years as t (user_id, year, allotted_hours, carry_hours, start_date, end_date, gen_method,
    consume_order, carry_expiry, carry_linked, issues, excel_ref, extra)
  values (auth.uid(), p_year, coalesce(app.n(o->'a'), 0), coalesce(app.n(o->'c'), 0), app.d(o->>'start'), app.d(o->>'end'),
    coalesce(nullif(o->>'genMethod',''), 'prop'), coalesce(nullif(o->>'consume',''), 'oldest'), app.d(o->>'carryExpiry'),
    app.b(o->'cLink'), coalesce(nullif(o->'issues', 'null'), '[]'), nullif(o->'xl', 'null'),
    o - array['a','c','start','end','genMethod','consume','carryExpiry','cLink','issues','xl'])
  on conflict (user_id, year) do update set (allotted_hours, carry_hours, start_date, end_date, gen_method, consume_order,
    carry_expiry, carry_linked, issues, excel_ref, extra) = (excluded.allotted_hours, excluded.carry_hours, excluded.start_date,
    excluded.end_date, excluded.gen_method, excluded.consume_order, excluded.carry_expiry, excluded.carry_linked,
    excluded.issues, excluded.excel_ref, excluded.extra) $$;

create function app.put_period(o jsonb) returns void language sql set search_path = '' as $$
  insert into public.vacation_periods as t (user_id, id, year, start_date, end_date, description, status, confirmed,
    hours_mode, fixed_hours, per_day_hours, tentative, bag, source, flag, notes, reference, requested_on, approved_on, extra)
  values (auth.uid(), o->>'id', app.n(o->'year')::integer, app.d(o->>'s'), app.d(o->>'e'), o->>'desc',
    coalesce(nullif(o->>'status',''), 'plan'), coalesce(app.b(o->'confirmed'), false),
    coalesce(nullif(o->>'hoursMode',''), 'calc'), coalesce(app.n(o->'fixedHours'), 0), app.n(o->'perDayH'),
    coalesce(app.b(o->'tentative'), false), coalesce(nullif(o->>'bag',''), 'auto'), o->>'src', o->>'flag', o->>'notes',
    o->>'ref', app.d(o->>'reqDate'), app.d(o->>'apprDate'),
    o - array['id','year','s','e','desc','status','confirmed','hoursMode','fixedHours','perDayH','tentative','bag','src','flag','notes','ref','reqDate','apprDate'])
  on conflict (user_id, id) do update set (year, start_date, end_date, description, status, confirmed, hours_mode,
    fixed_hours, per_day_hours, tentative, bag, source, flag, notes, reference, requested_on, approved_on, extra)
    = (excluded.year, excluded.start_date, excluded.end_date, excluded.description, excluded.status, excluded.confirmed,
    excluded.hours_mode, excluded.fixed_hours, excluded.per_day_hours, excluded.tentative, excluded.bag, excluded.source,
    excluded.flag, excluded.notes, excluded.reference, excluded.requested_on, excluded.approved_on, excluded.extra) $$;

create function app.put_permit(o jsonb) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.permits as t (user_id, id, type_id, type_name, legal_duration, agreed_duration, agreed_n, unit,
    criterion, continuous, status, documents, documents_ok, hours, notes, extra)
  values (auth.uid(), o->>'id', o->>'catalogId', o->>'type', o->>'legal', o->>'agreed', app.n(o->'agreedN'), o->>'unit',
    o->>'crit', app.b(o->'continuous'), coalesce(nullif(o->>'status',''), 'plan'), o->>'docs', app.b(o->'docsOk'),
    app.n(o->'hours'), o->>'notes',
    o - array['id','catalogId','type','legal','agreed','agreedN','segs','unit','crit','continuous','status','docs','docsOk','hours','notes'])
  on conflict (user_id, id) do update set (type_id, type_name, legal_duration, agreed_duration, agreed_n, unit, criterion,
    continuous, status, documents, documents_ok, hours, notes, extra) = (excluded.type_id, excluded.type_name,
    excluded.legal_duration, excluded.agreed_duration, excluded.agreed_n, excluded.unit, excluded.criterion,
    excluded.continuous, excluded.status, excluded.documents, excluded.documents_ok, excluded.hours, excluded.notes, excluded.extra);
  delete from public.permit_segments where user_id = auth.uid() and permit_id = o->>'id';
  insert into public.permit_segments (user_id, permit_id, position, start_date, end_date, extra)
  select auth.uid(), o->>'id', x.i, app.d(x.g->>'s'), app.d(x.g->>'e'), x.g - array['s','e']
  from jsonb_array_elements(coalesce(o->'segs', '[]')) with ordinality as x(g, i);
end $$;

create function app.put_catalog(p_items jsonb) returns void language plpgsql set search_path = '' as $$
begin
  delete from public.permit_types where user_id = auth.uid();
  insert into public.permit_types (user_id, id, position, name, legal, duration, unit, criterion, url, verified_on, notes, quota_hours, extra)
  select auth.uid(), o->>'id', i, coalesce(o->>'name', ''), o->>'legal', o->>'dur', o->>'unit', o->>'crit', o->>'url',
    app.d(o->>'verified'), o->>'notes', app.n(o->'quotaHours'),
    o - array['id','name','legal','dur','unit','crit','url','verified','notes','quotaHours']
  from jsonb_array_elements(coalesce(p_items, '[]')) with ordinality as x(o, i);
end $$;

create function app.put_calendar(p_year integer, o jsonb) returns void language plpgsql set search_path = '' as $$
declare r jsonb := coalesce(o->'rules', '{}');
begin
  delete from public.work_calendars where user_id = auth.uid() and year = p_year;  -- arrastra festivos y excepciones
  insert into public.work_calendars (user_id, year, configured, from_image, weekday_hours, friday_hours, eve_hours,
    summer_hours, weekend_hours, holiday_hours, summer_start, summer_end, priority, extra, rules_extra)
  values (auth.uid(), p_year, coalesce(app.b(o->'configured'), false), app.b(o->'fromImage'), app.n(r->'weekdayH'),
    app.n(r->'fridayH'), app.n(r->'eveH'), app.n(r->'summerH'), app.n(r->'weekendH'), app.n(r->'holidayH'),
    app.d(r->>'summerStart'), app.d(r->>'summerEnd'),
    case when jsonb_typeof(r->'priority') = 'array' then array(select jsonb_array_elements_text(r->'priority')) end,
    o - array['configured','fromImage','rules','holidays','exceptions'],
    r - array['weekdayH','fridayH','eveH','summerH','weekendH','holidayH','summerStart','summerEnd','priority']);
  insert into public.holidays (user_id, year, day, position, name, kind, note, sources, extra)
  select auth.uid(), p_year, app.d(h->>'d'), i, coalesce(h->>'name', ''), h->>'kind', h->>'note',
    case when jsonb_typeof(h->'src') = 'array' then array(select jsonb_array_elements_text(h->'src')) end,
    h - array['d','name','kind','note','src']
  from jsonb_array_elements(coalesce(o->'holidays', '[]')) with ordinality as x(h, i);
  insert into public.day_exceptions (user_id, year, day, position, hours, note, extra)
  select auth.uid(), p_year, app.d(e->>'d'), i, coalesce(app.n(e->'h'), 0), e->>'note', e - array['d','h','note']
  from jsonb_array_elements(coalesce(o->'exceptions', '[]')) with ordinality as x(e, i);
end $$;

-- p_items llega con lo más reciente primero (como en la app); se inserta al revés para que el id crezca con el tiempo.
create function app.add_log(p_items jsonb) returns void language sql set search_path = '' as $$
  insert into public.activity_log (user_id, at, action, detail)
  select auth.uid(), coalesce(nullif(l->>'t','')::timestamptz, now()), coalesce(l->>'a', ''), coalesce(l->>'d', '')
  from jsonb_array_elements(coalesce(p_items, '[]')) with ordinality as x(l, i)
  order by i desc $$;

-- ───────────────────────── Lectura: filas → estado de la app ────────────────────
create function app.export_state() returns jsonb language sql stable set search_path = '' as $$
select jsonb_build_object(
  'years', coalesce((select jsonb_object_agg(y.year::text,
      jsonb_build_object('a', y.allotted_hours, 'c', y.carry_hours,
        'start', coalesce(app.iso(y.start_date), ''), 'end', coalesce(app.iso(y.end_date), ''),
        'genMethod', y.gen_method, 'consume', y.consume_order, 'carryExpiry', app.iso(y.carry_expiry),
        'xl', y.excel_ref, 'issues', y.issues)
      || jsonb_strip_nulls(jsonb_build_object('cLink', y.carry_linked)) || y.extra)
    from public.work_years y where y.user_id = auth.uid()), '{}'),
  'periods', coalesce((select jsonb_agg(
      jsonb_strip_nulls(jsonb_build_object('id', p.id, 'year', p.year, 'desc', p.description, 'status', p.status,
        'confirmed', p.confirmed, 'hoursMode', p.hours_mode, 'fixedHours', p.fixed_hours, 'perDayH', p.per_day_hours,
        'tentative', p.tentative, 'bag', p.bag, 'src', p.source, 'flag', p.flag, 'notes', p.notes, 'ref', p.reference))
      || jsonb_build_object('s', app.iso(p.start_date), 'e', app.iso(p.end_date),
        'reqDate', coalesce(app.iso(p.requested_on), ''), 'apprDate', coalesce(app.iso(p.approved_on), ''))
      || p.extra order by p.seq)
    from public.vacation_periods p where p.user_id = auth.uid()), '[]'),
  'permits', coalesce((select jsonb_agg(
      jsonb_strip_nulls(jsonb_build_object('id', p.id, 'catalogId', p.type_id, 'type', p.type_name,
        'legal', p.legal_duration, 'agreed', p.agreed_duration, 'unit', p.unit, 'crit', p.criterion,
        'continuous', p.continuous, 'status', p.status, 'docs', p.documents, 'docsOk', p.documents_ok, 'notes', p.notes))
      || jsonb_build_object(
        'agreedN', coalesce(to_jsonb(p.agreed_n), '""'), 'hours', coalesce(to_jsonb(p.hours), '""'),
        'segs', coalesce((select jsonb_agg(jsonb_build_object('s', coalesce(app.iso(g.start_date), ''),
                  'e', coalesce(app.iso(g.end_date), '')) || g.extra order by g.position)
                from public.permit_segments g where g.user_id = p.user_id and g.permit_id = p.id), '[]'))
      || p.extra order by p.seq)
    from public.permits p where p.user_id = auth.uid()), '[]'),
  'catalog', coalesce((select jsonb_agg(
      jsonb_strip_nulls(jsonb_build_object('id', c.id, 'name', c.name, 'legal', c.legal, 'dur', c.duration,
        'unit', c.unit, 'crit', c.criterion, 'url', c.url, 'notes', c.notes))
      || jsonb_build_object('verified', coalesce(app.iso(c.verified_on), ''), 'quotaHours', c.quota_hours)
      || c.extra order by c.position)
    from public.permit_types c where c.user_id = auth.uid()), '[]'),
  'calendars', coalesce((select jsonb_object_agg(k.year::text,
      jsonb_build_object('configured', k.configured,
        'rules', jsonb_strip_nulls(jsonb_build_object('weekdayH', k.weekday_hours, 'fridayH', k.friday_hours,
            'eveH', k.eve_hours, 'summerH', k.summer_hours, 'weekendH', k.weekend_hours, 'holidayH', k.holiday_hours,
            'summerStart', app.iso(k.summer_start), 'summerEnd', app.iso(k.summer_end), 'priority', to_jsonb(k.priority)))
          || k.rules_extra,
        'holidays', coalesce((select jsonb_agg(
              jsonb_strip_nulls(jsonb_build_object('d', app.iso(h.day), 'name', h.name, 'kind', h.kind, 'note', h.note, 'src', to_jsonb(h.sources)))
              || h.extra order by h.position, h.day)
            from public.holidays h where h.user_id = k.user_id and h.year = k.year), '[]'),
        'exceptions', coalesce((select jsonb_agg(
              jsonb_strip_nulls(jsonb_build_object('d', app.iso(e.day), 'h', e.hours, 'note', e.note))
              || e.extra order by e.position, e.day)
            from public.day_exceptions e where e.user_id = k.user_id and e.year = k.year), '[]'))
      || jsonb_strip_nulls(jsonb_build_object('fromImage', k.from_image)) || k.extra)
    from public.work_calendars k where k.user_id = auth.uid()), '{}'),
  'log', coalesce((select jsonb_agg(jsonb_build_object(
        't', to_char(l.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'a', l.action, 'd', l.detail) order by l.id desc)
    from (select * from public.activity_log where user_id = auth.uid() order by id desc limit 400) l), '[]'),
  'meta', coalesce((select app_meta from public.profiles where user_id = auth.uid()), '{}')
) $$;

-- ───────────────────────── Copia desde el modelo anterior ───────────────────────
create function app.import_legacy() returns void language plpgsql set search_path = '' as $$
declare uid uuid := auth.uid(); docs jsonb; k text; v jsonb; src timestamptz;
begin
  select jsonb_object_agg(doc, data -> 'data') filter (where doc <> 'backup'), max(updated_at) filter (where doc <> 'backup')
    into docs, src from public.app_docs where user_id = uid;
  if docs is null then return; end if;
  delete from public.work_years where user_id = uid;        -- arrastra los periodos
  delete from public.permits where user_id = uid;           -- arrastra los tramos
  delete from public.work_calendars where user_id = uid;    -- arrastra festivos y excepciones
  delete from public.activity_log where user_id = uid;
  for k, v in select * from jsonb_each(coalesce(docs->'years', '{}')) loop perform app.put_year(k::integer, v); end loop;
  for v in select * from jsonb_array_elements(coalesce(docs->'periods', '[]')) loop perform app.put_period(v); end loop;
  for v in select * from jsonb_array_elements(coalesce(docs->'permits', '[]')) loop perform app.put_permit(v); end loop;
  perform app.put_catalog(docs->'catalog');
  for k, v in select * from jsonb_each(coalesce(docs->'calendars', '{}')) loop perform app.put_calendar(k::integer, v); end loop;
  perform app.add_log(docs->'log');
  insert into public.backups (user_id, data)
    select uid, data from public.app_docs where user_id = uid and doc = 'backup' and data ? 'json';
  update public.profiles set app_meta = coalesce(docs->'meta', '{}'), revision = revision + 1,
    imported_revision = revision + 1, imported_at = src where user_id = uid;
end $$;

-- ───────────────────────────────── API pública ──────────────────────────────────
-- Carga inicial. Copia app_docs la primera vez, y de nuevo solo si la versión anterior
-- ha escrito después Y todavía no se ha guardado nada con la versión nueva.
create function public.bootstrap() returns jsonb language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); p public.profiles; src timestamptz;
begin
  if uid is null then raise exception 'no_auth' using errcode = '28000'; end if;
  perform app.ensure_profile();
  select * into p from public.profiles where user_id = uid for update;
  select max(updated_at) into src from public.app_docs where user_id = uid and doc <> 'backup';
  if src is not null and ((p.imported_at is null and p.revision = 0)
      or (p.revision = p.imported_revision and src > p.imported_at)) then
    perform app.import_legacy();
    select * into p from public.profiles where user_id = uid;
  end if;
  return jsonb_build_object(
    'revision', p.revision,
    'profile', jsonb_build_object('name', p.full_name, 'avatar', p.avatar_url),
    'templates', coalesce((select jsonb_agg(to_jsonb(t) order by t.year, t.region) from public.calendar_templates t), '[]'),
    'state', app.export_state());
end $$;

-- Guardado atómico de los cambios. Falla con 409 si los datos cambiaron desde p_base_revision.
create function public.apply_changes(p_base_revision bigint, p_changes jsonb) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); rev bigint; k text; v jsonb;
begin
  if uid is null then raise exception 'no_auth' using errcode = '28000'; end if;
  select revision into rev from public.profiles where user_id = uid for update;
  if rev is null or rev <> p_base_revision then
    raise exception 'conflict' using errcode = 'PT409';
  end if;
  for k, v in select * from jsonb_each(coalesce(p_changes #> '{years,upsert}', '{}')) loop perform app.put_year(k::integer, v); end loop;
  for k, v in select * from jsonb_each(coalesce(p_changes #> '{calendars,upsert}', '{}')) loop perform app.put_calendar(k::integer, v); end loop;
  delete from public.work_calendars where user_id = uid
    and year::text in (select jsonb_array_elements_text(coalesce(p_changes #> '{calendars,delete}', '[]')));
  delete from public.vacation_periods where user_id = uid
    and id in (select jsonb_array_elements_text(coalesce(p_changes #> '{periods,delete}', '[]')));
  for v in select * from jsonb_array_elements(coalesce(p_changes #> '{periods,upsert}', '[]')) loop perform app.put_period(v); end loop;
  delete from public.permits where user_id = uid
    and id in (select jsonb_array_elements_text(coalesce(p_changes #> '{permits,delete}', '[]')));
  for v in select * from jsonb_array_elements(coalesce(p_changes #> '{permits,upsert}', '[]')) loop perform app.put_permit(v); end loop;
  delete from public.work_years where user_id = uid
    and year::text in (select jsonb_array_elements_text(coalesce(p_changes #> '{years,delete}', '[]')));
  if p_changes ? 'catalog' then perform app.put_catalog(p_changes->'catalog'); end if;
  if p_changes ? 'log' then perform app.add_log(p_changes->'log'); end if;
  update public.profiles set revision = revision + 1,
    app_meta = case when p_changes ? 'meta' then p_changes->'meta' else app_meta end
  where user_id = uid returning revision into rev;
  return rev;
end $$;

revoke execute on all functions in schema app from public, anon;
grant execute on all functions in schema app to authenticated;
revoke execute on function public.bootstrap() from public, anon;
revoke execute on function public.apply_changes(bigint, jsonb) from public, anon;
grant execute on function public.bootstrap() to authenticated;
grant execute on function public.apply_changes(bigint, jsonb) to authenticated;

-- ──────────────────────── Plantilla compartida (datos oficiales) ────────────────
insert into public.calendar_templates (id, year, region, name, holidays) values
('navarra-pamplona-2027', 2027, 'Navarra · Pamplona', 'Festivos oficiales de Navarra y locales de Pamplona 2027', '[
 {"d":"2027-01-01","name":"Año Nuevo","kind":"nacional","src":["bon27"]},
 {"d":"2027-01-06","name":"Epifanía del Señor","kind":"nacional","src":["bon27"]},
 {"d":"2027-03-19","name":"San José","kind":"autonomico","src":["bon27"]},
 {"d":"2027-03-25","name":"Jueves Santo","kind":"nacional","src":["bon27"]},
 {"d":"2027-03-26","name":"Viernes Santo","kind":"nacional","src":["bon27"]},
 {"d":"2027-03-29","name":"Lunes de Pascua","kind":"autonomico","src":["bon27"]},
 {"d":"2027-07-07","name":"San Fermín","kind":"local","src":["sec"],"note":"Fiesta local de Pamplona según fuente secundaria: confirmar"},
 {"d":"2027-10-12","name":"Fiesta Nacional de España","kind":"nacional","src":["bon27"]},
 {"d":"2027-11-01","name":"Todos los Santos","kind":"nacional","src":["bon27"]},
 {"d":"2027-11-29","name":"San Saturnino","kind":"local","src":["sec"],"note":"Fiesta local de Pamplona según fuente secundaria: confirmar"},
 {"d":"2027-12-03","name":"San Francisco Javier","kind":"autonomico","src":["bon27"],"note":"Día de Navarra"},
 {"d":"2027-12-06","name":"Día de la Constitución","kind":"nacional","src":["bon27"]},
 {"d":"2027-12-08","name":"Inmaculada Concepción","kind":"nacional","src":["bon27"]}
]'::jsonb);
