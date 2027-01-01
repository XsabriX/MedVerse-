-- DRAFT. Requires 001 and 002. Provision administrators manually as database owner.
begin;
create table medverse_private.reviews (
  id uuid primary key default gen_random_uuid(),
  kind text not null check(kind in ('question','image')),
  original jsonb not null,
  proposal jsonb not null,
  source text not null check(char_length(source) between 1 and 1000),
  license text not null default '' check(char_length(license)<=500),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_by uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table medverse_private.reviews enable row level security;
revoke all on medverse_private.reviews from public,anon,authenticated;
create function public.medverse_admin_action(p_action text,p_args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v text; target text:=p_args->>'target'; flag boolean;
begin
  if not medverse_private.verified() or not exists(select 1 from medverse_private.admins where user_id=u) then
    return jsonb_build_object('error','Administrator access required'); end if;
  if p_action='overview' then
    return jsonb_build_object(
      'students',(select count(*) from auth.users),
      'questions',(select count(*) from public.questions where approved is true),
      'rooms',(select count(*) from medverse_private.rooms),
      'pending_reports',(select count(*) from medverse_private.reports where not resolved),
      'features',coalesce((select jsonb_agg(to_jsonb(f)) from medverse_private.features f),'[]'::jsonb),
      'reports',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,room_id,reason,created_at from medverse_private.reports
        where not resolved order by created_at desc limit 100) x),'[]'::jsonb),
      'reviews',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from medverse_private.reviews order by created_at desc limit 100) x),'[]'::jsonb),
      'audit',coalesce((select jsonb_agg(to_jsonb(x)) from (select action,target,created_at from medverse_private.audit
        order by created_at desc limit 100) x),'[]'::jsonb));
  end if;
  if p_action='students' THEN
    return jsonb_build_object('students',coalesce((select jsonb_agg(to_jsonb(x)) from
      (select a.id,a.email_confirmed_at is not null as verified,coalesce(b.enabled,true) as study_enabled
       from auth.users a left join medverse_private.access b on b.user_id=a.id
       where target is null or a.id::text>target order by a.id limit 100) x),'[]'::jsonb));
  end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,0));
  if (select count(*) from medverse_private.events where user_id=u and created_at>now()-interval '1 minute')>=20 then
    return jsonb_build_object('error','Rate limit reached'); end if;
  insert into medverse_private.events(user_id) values(u);
  if p_action='feature' then
    if coalesce(jsonb_typeof(p_args->'enabled'),'')<>'boolean' then return jsonb_build_object('error','Invalid value'); end if;
    flag:=(p_args->>'enabled')::boolean;
    update medverse_private.features set enabled=flag where name=target;
    if not found then return jsonb_build_object('error','Unknown feature'); end if;
  elsif p_action='access' then
    if coalesce(jsonb_typeof(p_args->'enabled'),'')<>'boolean' then return jsonb_build_object('error','Invalid value'); end if;
    flag:=(p_args->>'enabled')::boolean;
    if target=u::text then return jsonb_build_object('error','Cannot change your own access'); end if;
    if not exists(select 1 from auth.users where id::text=target) then return jsonb_build_object('error','Unknown student'); end if;
    insert into medverse_private.access(user_id,enabled) select id,flag from auth.users where id::text=target
      on conflict(user_id) do update set enabled=excluded.enabled;
  elsif p_action='resolve_report' then
    update medverse_private.reports set resolved=true where id::text=target;
    if not found then return jsonb_build_object('error','Unknown report'); end if;
  elsif p_action='hide_note' then
    update medverse_private.notes set hidden=true where id::text=target;
    if not found then return jsonb_build_object('error','Unknown note'); end if;
  elsif p_action='stage_review' then
    if coalesce(p_args->>'kind','') not in ('question','image') or
       coalesce(jsonb_typeof(p_args->'original'),'')<>'object' or coalesce(jsonb_typeof(p_args->'proposal'),'')<>'object' or
       length(p_args::text)>30000 or length(coalesce(p_args->>'source','')) not between 1 and 1000 or
       length(coalesce(p_args->>'license',''))>500 then return jsonb_build_object('error','Invalid review'); end if;
    insert into medverse_private.reviews(kind,original,proposal,source,license,created_by)
      values(p_args->>'kind',p_args->'original',p_args->'proposal',p_args->>'source',coalesce(p_args->>'license',''),u)
      returning id::text into target;
  elsif p_action='review_decision' then
    v:=p_args->>'status';
    if coalesce(v,'') not in ('approved','rejected') then return jsonb_build_object('error','Invalid decision'); end if;
    update medverse_private.reviews set status=v,reviewed_by=u where id::text=target and status='pending'
      and (v<>'approved' or kind<>'image' or length(btrim(license))>0);
    if not found then return jsonb_build_object('error','Review unavailable or image license missing'); end if;
  else return jsonb_build_object('error','Unknown action');
  end if;
  insert into medverse_private.audit(actor_id,action,target) values(u,p_action,left(target,100));
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.medverse_admin_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.medverse_admin_action(text,jsonb) to authenticated;
commit;
