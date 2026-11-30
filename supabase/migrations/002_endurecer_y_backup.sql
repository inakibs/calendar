-- Ya aplicada en el proyecto. Se conserva aquí como referencia.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
alter table public.app_docs drop constraint app_docs_doc_check;
alter table public.app_docs add constraint app_docs_doc_check check (doc in ('calendars','catalog','log','meta','periods','permits','years','backup'));
