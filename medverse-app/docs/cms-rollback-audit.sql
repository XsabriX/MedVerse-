-- DRAFT: install in a separate reviewed staging project before production.
-- No existing student, question, attempt or bookmark rows are changed.
-- Role assignments require the database owner. There is no self-enrolment RPC.
begin;
create schema if not exists medverse_cms;
revoke all on schema medverse_cms from public,anon,authenticated;
create table medverse_cms.roles(user_id uuid primary key references auth.users(id) on delete cascade,role text not null check(role in ('administrator','clinical_reviewer')));
create table medverse_cms.proposals(id uuid primary key default gen_random_uuid(),kind text not null check(kind in ('question','explanation','chapter','image','disease','workspace')),target text not null,original jsonb not null,proposal jsonb not null,source text not null check(source like 'https://%'),permission text not null check(length(permission) between 1 and 500),author uuid not null references auth.users(id),status text not null default 'pending' check(status in ('pending','approved','rejected')),reviewer uuid references auth.users(id),review_note text,created_at timestamptz not null default now(),reviewed_at timestamptz,check(octet_length(original::text)<=65536 and octet_length(proposal::text)<=65536));
create table medverse_cms.audit(id bigint generated always as identity primary key,actor uuid not null,action text not null,target text not null,at timestamptz not null default now());
create table medverse_cms.student_flags(user_id uuid primary key references auth.users(id),enabled boolean not null default true,reason text not null,changed_by uuid not null,changed_at timestamptz not null default now());
alter table medverse_cms.roles enable row level security;
alter table medverse_cms.proposals enable row level security;
alter table medverse_cms.audit enable row level security;
alter table medverse_cms.student_flags enable row level security;
revoke all on all tables in schema medverse_cms from public,anon,authenticated;
create function public.medverse_content_cms(p_action text,p_args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();r text;p medverse_cms.proposals;new_id uuid;k text;
begin
 if u is null or not exists(select 1 from auth.users where id=u and email_confirmed_at is not null) then return jsonb_build_object('error','Verified sign-in required');end if;
 select role into r from medverse_cms.roles where user_id=u;
 if r is null then return jsonb_build_object('error','Administrator or clinical reviewer access required');end if;
 if octet_length(p_args::text)>140000 then return jsonb_build_object('error','Request too large');end if;
 if p_action='capabilities' then return jsonb_build_object('role',r,'publishing_enabled',false);end if;
 if p_action='overview' then return jsonb_build_object('proposals',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from medverse_cms.proposals order by created_at desc limit 100)x),'[]'::jsonb),'audit',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from medverse_cms.audit order by id desc limit 100)x),'[]'::jsonb));end if;
 if p_action='stage' then
  if r<>'administrator' then return jsonb_build_object('error','Administrator access required');end if;
  k:=p_args->>'kind';if coalesce(k,'') not in ('question','explanation','chapter','image','disease','workspace') or coalesce(p_args->>'source','') not like 'https://%' or length(coalesce(p_args->>'permission',''))=0 or coalesce(jsonb_typeof(p_args->'original'),'')<>'object' or coalesce(jsonb_typeof(p_args->'proposal'),'')<>'object' then return jsonb_build_object('error','Invalid sourced proposal');end if;
  if k='image' and (coalesce(p_args#>>'{proposal,url}','') not like 'https://%' or coalesce(p_args#>>'{proposal,licenseUrl}','') not like 'https://%' or length(coalesce(p_args#>>'{proposal,author}',''))=0 or length(coalesce(p_args#>>'{proposal,license}',''))=0) then return jsonb_build_object('error','Image license and attribution required');end if;
  if k='explanation' and p_args#>'{proposal,answer_index}' is not null and p_args#>'{proposal,answer_index}' is distinct from p_args#>'{original,answer_index}' then return jsonb_build_object('error','Source answer key must be preserved');end if;
  insert into medverse_cms.proposals(kind,target,original,proposal,source,permission,author) values(k,left(coalesce(p_args->>'target',''),160),p_args->'original',p_args->'proposal',p_args->>'source',p_args->>'permission',u) returning id into new_id;
 elsif p_action='review' then
  select * into p from medverse_cms.proposals where id=(p_args->>'id')::uuid for update;
  if not found or p.status<>'pending' or p.author=u then return jsonb_build_object('error','Independent review required');end if;
  if p.kind in ('question','explanation','image','disease','workspace') and r<>'clinical_reviewer' then return jsonb_build_object('error','Clinical reviewer required');end if;
  if coalesce(p_args->>'status','') not in ('approved','rejected') or length(coalesce(p_args->>'note',''))=0 then return jsonb_build_object('error','Decision and review note required');end if;
  if p.kind='workspace' and p_args->>'status'='approved' and (length(coalesce(p.proposal->>'test_report',''))=0 or length(coalesce(p.proposal->>'clinical_review',''))=0) then return jsonb_build_object('error','Test report and clinical review required');end if;
  update medverse_cms.proposals set status=p_args->>'status',reviewer=u,review_note=left(p_args->>'note',2000),reviewed_at=now() where id=p.id;new_id:=p.id;
 elsif p_action='student_flag' then
  if r<>'administrator' or coalesce(jsonb_typeof(p_args->'enabled'),'')<>'boolean' or length(coalesce(p_args->>'reason',''))=0 then return jsonb_build_object('error','Administrator and reason required');end if;
  insert into medverse_cms.student_flags(user_id,enabled,reason,changed_by) values((p_args->>'user_id')::uuid,(p_args->>'enabled')::boolean,left(p_args->>'reason',500),u) on conflict(user_id) do update set enabled=excluded.enabled,reason=excluded.reason,changed_by=u,changed_at=now();
 else return jsonb_build_object('error','Unknown action; direct publication and workspace unlocking are disabled');end if;
 insert into medverse_cms.audit(actor,action,target) values(u,p_action,coalesce(new_id::text,p_args->>'user_id',''));
 return jsonb_build_object('ok',true,'id',new_id,'publishing_enabled',false);
end $$;
revoke all on function public.medverse_content_cms(text,jsonb) from public,anon,authenticated;
grant execute on function public.medverse_content_cms(text,jsonb) to authenticated;

do $test$
declare ids uuid[];u uuid;v uuid;result jsonb;pid uuid;denied boolean:=false;
begin
 select array_agg(id) into ids from (select id from auth.users where email_confirmed_at is not null order by id limit 2)x;
 if coalesce(array_length(ids,1),0)<2 then raise exception 'Two confirmed identities required';end if;u:=ids[1];v:=ids[2];
 perform set_config('request.jwt.claim.sub',u::text,true);
 result:=public.medverse_content_cms('overview');if result->>'error' is distinct from 'Administrator or clinical reviewer access required' then raise exception 'Ordinary student not denied';end if;
 insert into medverse_cms.roles values(u,'administrator'),(v,'clinical_reviewer');
 result:=public.medverse_content_cms('stage','{}');if result->>'error' is distinct from 'Invalid sourced proposal' then raise exception 'Missing fields accepted';end if;
 result:=public.medverse_content_cms('stage','{"kind":"explanation","target":"test-fixture","original":{"answer_index":1},"proposal":{"answer_index":0},"source":"https://example.org/fixture","permission":"Non-clinical test fixture"}');if result->>'error' is distinct from 'Source answer key must be preserved' then raise exception 'Source key replacement accepted';end if;
 result:=public.medverse_content_cms('stage','{"kind":"explanation","target":"test-fixture","original":{"answer_index":1},"proposal":{"explanation":"Non-clinical test fixture"},"source":"https://example.org/fixture","permission":"Non-clinical test fixture"}');if result->>'ok' is distinct from 'true' then raise exception 'Admin staging failed';end if;pid:=(result->>'id')::uuid;
 result:=public.medverse_content_cms('review',jsonb_build_object('id',pid,'status','approved','note','Fixture review'));if result->>'error' is distinct from 'Independent review required' then raise exception 'Self approval accepted';end if;
 perform set_config('request.jwt.claim.sub',v::text,true);
 result:=public.medverse_content_cms('stage','{}');if result->>'error' is distinct from 'Administrator access required' then raise exception 'Reviewer could stage';end if;
 result:=public.medverse_content_cms('student_flag',jsonb_build_object('user_id',u,'enabled',false,'reason','Fixture'));if result->>'error' is distinct from 'Administrator and reason required' then raise exception 'Reviewer could flag student';end if;
 result:=public.medverse_content_cms('review',jsonb_build_object('id',pid,'status','approved','note','Non-clinical fixture review'));if result->>'ok' is distinct from 'true' then raise exception 'Independent reviewer failed';end if;
 result:=public.medverse_content_cms('publish');if result->>'error' not like 'Unknown action%' then raise exception 'Unexpected publishing path';end if;
 if exists(select 1 from medverse_cms.student_flags) then raise exception 'Unexpected student flag writes';end if;
 if (select count(*) from medverse_cms.audit)<>2 then raise exception 'Audit count differs';end if;
 if has_schema_privilege('authenticated','medverse_cms','USAGE') or has_table_privilege('authenticated','medverse_cms.roles','INSERT') or has_table_privilege('authenticated','medverse_cms.proposals','UPDATE') then raise exception 'Direct access grants detected';end if;
end $test$;
select 'PASS: student denial, admin staging, source key preservation, self-review denial, independent review, role separation, audit, direct-access grants and locked publication' as verification;
rollback;
