-- Datos ficticios con todas las formas que usa la app. Falla (raise) en cuanto algo no cuadra.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
insert into public.app_docs (user_id, doc, data)
select '00000000-0000-0000-0000-00000000000a', k, jsonb_build_object('data', v) from jsonb_each('{
 "years":{"2031":{"a":182,"c":15.47,"start":"2031-01-01","end":"2031-12-31","genMethod":"prop","consume":"oldest","carryExpiry":null,"xl":{"total":197.47,"end":-2,"snap":{"gen":1.5}},"issues":["algo"]},
          "2032":{"a":176.47,"c":-2,"start":"2032-01-01","end":"2032-12-31","genMethod":"linear","consume":"manual","carryExpiry":"2032-06-30","cLink":true,"xl":null,"issues":[]}},
 "periods":[
  {"id":"z9","year":2031,"s":"2031-03-03","e":"2031-03-04","desc":"","status":"plan","confirmed":false,"hoursMode":"calc","fixedHours":0,"reqDate":"","apprDate":"","notes":"","ref":"","tentative":false,"bag":"auto","src":"","flag":""},
  {"id":"a1","year":2031,"s":null,"e":null,"desc":"sin fecha","status":"done","confirmed":true,"hoursMode":"fixed","fixedHours":8.25,"reqDate":"2031-01-02","apprDate":"2031-01-03","notes":"n","ref":"R","tentative":true,"bag":"carry","src":"carry","flag":"f","campoFuturo":{"x":1}},
  {"id":"m5","year":2032,"s":"2032-02-02","e":"2032-02-02","desc":"horas","status":"appr","confirmed":false,"hoursMode":"perday","perDayH":2,"fixedHours":0,"reqDate":"","apprDate":"","notes":"","ref":"","tentative":false,"bag":"year","src":"","flag":""}],
 "permits":[{"id":"p1","catalogId":"x","type":"T","legal":"1 día","agreed":"1 día","agreedN":"","segs":[{"s":"2031-05-05","e":"2031-05-06"},{"s":"","e":""}],"unit":"natural","crit":"c","continuous":true,"status":"plan","docs":"","docsOk":false,"hours":0,"notes":""}],
 "catalog":[{"id":"x","name":"X","legal":"","dur":"1","unit":"natural","crit":"c","url":"","verified":"2031-01-01","notes":"","quotaHours":null},{"id":"y","name":"Y","legal":"L","dur":"2","unit":"horas","crit":"c","url":"u","verified":"","notes":"n","quotaHours":20}],
 "calendars":{"2031":{"configured":true,"fromImage":true,"rules":{"weekdayH":8.25,"fridayH":7,"eveH":7,"summerH":7,"weekendH":0,"holidayH":0,"summerStart":"2031-06-30","summerEnd":"2031-09-05","priority":["exception","holiday"]},
    "holidays":[{"d":"2031-05-01","name":"B","kind":"nacional","src":["a","b"],"note":""},{"d":"2031-01-01","name":"A","kind":"nacional","src":[]}],
    "exceptions":[{"d":"2031-07-07","h":7,"note":"z"},{"d":"2031-01-02","h":0,"note":""}]}},
 "log":[{"t":"2031-02-02T10:00:00.123Z","a":"B","d":"2"},{"t":"2031-01-01T09:00:00.000Z","a":"A","d":"1"}],
 "meta":{"imported":true,"importedAt":"2031-01-01T00:00:00.000Z","ack":{"k":"2031-01-01"}}
}'::jsonb) as j(k, v);
create function public.ok(c boolean, m text) returns void language plpgsql as $$ begin if c is distinct from true then raise exception 'FALLO: %', m; else raise notice 'ok  %', m; end if; end $$;

-- Usuario A: copia fiel
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","user_metadata":{"full_name":"Persona A"}}';
create temp table r on commit drop as select public.bootstrap() as j;
select ok((select j->'state'->d.doc from r) = d.data->'data', 'copia idéntica: ' || d.doc) from public.app_docs d where doc <> 'backup' order by doc;
select ok((select j->'profile'->>'name' from r) = 'Persona A', 'perfil creado');
select ok((public.bootstrap()->>'revision') = '1', 'segunda carga no vuelve a copiar');
commit;

-- La versión anterior escribe antes de que se guarde nada nuevo: se vuelve a copiar
update public.app_docs set data = jsonb_set(data, '{data,0,desc}', '"cambiado en la app antigua"') where doc = 'periods';
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
select ok(public.bootstrap() #>> '{state,periods,0,desc}' = 'cambiado en la app antigua', 'recopia si solo escribió la app antigua');
-- Guardado con la versión nueva
select ok(public.apply_changes(2, '{"periods":{"upsert":[{"id":"n1","year":2033,"s":"2033-01-10","e":"2033-01-10","status":"plan","hoursMode":"calc","fixedHours":0,"perDayH":""}],"delete":["a1"]},
  "years":{"upsert":{"2033":{"a":100,"c":0,"start":"2033-01-01","end":"2033-12-31"}}},"log":[{"t":"2033-01-01T00:00:00.000Z","a":"nuevo","d":""}],"meta":{"imported":true,"x":1}}') = 3, 'guardar sube la revisión');
select ok(jsonb_path_query_array(app.export_state(), '$.periods[*].id') = '["z9","m5","n1"]', 'alta y baja de periodos; orden conservado');
select ok(app.export_state() #>> '{log,0,a}' = 'nuevo' and app.export_state() #>> '{meta,x}' = '1', 'registro y metadatos');
commit;
update public.app_docs set data = jsonb_set(data, '{data,0,desc}', '"otra vez antigua"') where doc = 'periods';
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
select ok(public.bootstrap() #>> '{state,periods,0,desc}' = 'cambiado en la app antigua', 'tras guardar en la nueva, la antigua ya no pisa nada');
do $$ begin perform public.apply_changes(1, '{"meta":{}}'); raise exception 'FALLO: aceptó una revisión antigua';
exception when sqlstate 'PT409' then raise notice 'ok  rechaza guardar sobre una revisión antigua'; end $$;
do $$ begin perform public.apply_changes(3, '{"periods":{"upsert":[{"id":"ok1","year":2031},{"id":"mal","year":2031,"s":"2031-02-02","e":"2031-01-01"}]}}'); raise exception 'FALLO: aceptó fechas invertidas';
exception when check_violation then raise notice 'ok  un cambio inválido se rechaza'; end $$;
select ok(not exists(select 1 from public.vacation_periods where id = 'ok1'), 'y no deja nada a medias');
select public.apply_changes(3, '{"years":{"delete":["2032"]}}');
select ok(not exists(select 1 from public.vacation_periods where year = 2032), 'borrar un ejercicio borra sus periodos');
insert into public.backups (data) select '{"n":1}' from generate_series(1, 15);
select ok((select count(*) from public.backups) = 10, 'se conservan 10 copias');
commit;

-- Usuario B: aislamiento
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
select ok((public.bootstrap()->'state'->'years') = '{}' , 'usuario nuevo empieza vacío');
select ok(jsonb_array_length(public.bootstrap()->'templates') = 1, 've la plantilla compartida');
select ok((select count(*) from public.vacation_periods) + (select count(*) from public.permits) + (select count(*) from public.holidays)
  + (select count(*) from public.activity_log) + (select count(*) from public.backups) + (select count(*) from public.app_docs) = 0, 'no ve nada de A');
select ok((select count(*) from public.profiles) = 1, 'solo ve su perfil');
with u as (update public.vacation_periods set description = 'hack' returning 1), d as (delete from public.permits returning 1)
  select ok((select count(*) from u) + (select count(*) from d) = 0, 'no puede modificar ni borrar lo de A');
do $$ begin insert into public.work_years (user_id, year) values ('00000000-0000-0000-0000-00000000000a', 2040); raise exception 'FALLO: escribió como A';
exception when insufficient_privilege then raise notice 'ok  no puede escribir en nombre de A'; end $$;
do $$ begin insert into public.permit_segments (permit_id, position) values ('p1', 9); raise exception 'FALLO: colgó un tramo de un permiso de A';
exception when foreign_key_violation then raise notice 'ok  no puede enlazar con filas de A'; end $$;
do $$ begin update public.calendar_templates set name = 'x'; raise exception 'FALLO: modificó la plantilla';
exception when insufficient_privilege then raise notice 'ok  la plantilla es de solo lectura'; end $$;
select public.apply_changes(0, '{"years":{"upsert":{"2031":{"a":10,"c":0}}},"periods":{"upsert":[{"id":"z9","year":2031}]}}');
commit;
select ok((select count(*) from public.vacation_periods where id = 'z9') = 2, 'dos usuarios pueden usar el mismo id');

-- Sin sesión
begin; set local role anon;
do $$ begin perform 1 from public.vacation_periods; raise exception 'FALLO: anon lee'; exception when insufficient_privilege then raise notice 'ok  anon no lee tablas'; end $$;
do $$ begin perform public.bootstrap(); raise exception 'FALLO: anon ejecuta'; exception when insufficient_privilege then raise notice 'ok  anon no ejecuta funciones'; end $$;
commit;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select ok((select count(*) from public.vacation_periods) = 1 and (select count(*) from public.activity_log) = 0, 'borrar la cuenta borra todos sus datos');
