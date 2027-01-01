-- DRAFT. Apply only in a reviewed staging project after backing up the database.
-- No existing student, question or attempt rows are modified.
begin;
create schema medverse_private;
revoke all on schema medverse_private from public, anon, authenticated;
create table medverse_private.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  code uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null default now() + interval '7 days',
  goal text not null default '' check (char_length(goal) <= 300),
  scheduled_at timestamptz,
  created_at timestamptz not null default now()
);
create table medverse_private.members (
  room_id uuid references medverse_private.rooms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  alias text not null check (char_length(alias) between 1 and 40),
  primary key (room_id,user_id)
);
create table medverse_private.notes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references medverse_private.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on medverse_private.notes(room_id,created_at desc);
create table medverse_private.blocks (
  user_id uuid references auth.users(id) on delete cascade,
  target_id uuid references auth.users(id) on delete cascade,
  primary key(user_id,target_id), check(user_id <> target_id)
);
create table medverse_private.friendships (
  requester uuid references auth.users(id) on delete cascade,
  recipient uuid references auth.users(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','accepted','declined')),
  primary key(requester,recipient), check(requester<>recipient)
);
create table medverse_private.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references medverse_private.rooms(id) on delete cascade,
  reason text not null check(char_length(reason) between 1 and 500),
  created_at timestamptz not null default now(), resolved boolean not null default false
);
create table medverse_private.events (
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on medverse_private.events(user_id,created_at);
create table medverse_private.quizzes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references medverse_private.rooms(id) on delete cascade,
  question_id text not null,
  ends_at timestamptz not null,
  closed boolean not null default false
);
create table medverse_private.responses (
  quiz_id uuid references medverse_private.quizzes(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  selected integer not null, correct boolean not null,
  primary key(quiz_id,user_id)
);
create table medverse_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table medverse_private.access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true
);
create table medverse_private.features (
  name text primary key, enabled boolean not null default false
);
insert into medverse_private.features(name) values ('rooms'),('progress');
create table medverse_private.audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null, target text, created_at timestamptz not null default now()
);
alter table medverse_private.rooms enable row level security;
alter table medverse_private.members enable row level security;
alter table medverse_private.notes enable row level security;
alter table medverse_private.blocks enable row level security;
alter table medverse_private.friendships enable row level security;
alter table medverse_private.reports enable row level security;
alter table medverse_private.events enable row level security;
alter table medverse_private.quizzes enable row level security;
alter table medverse_private.responses enable row level security;
alter table medverse_private.admins enable row level security;
alter table medverse_private.access enable row level security;
alter table medverse_private.features enable row level security;
alter table medverse_private.audit enable row level security;
revoke all on all tables in schema medverse_private from public, anon, authenticated;

create function medverse_private.verified() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from auth.users where id = (select auth.uid()) and email_confirmed_at is not null)
$$;
create function medverse_private.blocked(a uuid,b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from medverse_private.blocks
    where (user_id=a and target_id=b) or (user_id=b and target_id=a))
$$;
create function medverse_private.feature_allowed(feature text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select enabled from medverse_private.features where name=feature),false)
    and not exists(select 1 from medverse_private.access where user_id=(select auth.uid()) and not enabled)
$$;
revoke all on function medverse_private.verified(), medverse_private.blocked(uuid,uuid) from public,anon,authenticated;
revoke all on function medverse_private.feature_allowed(text) from public,anon,authenticated;

create function public.medverse_room_action(p_action text,p_args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid(); r medverse_private.rooms%rowtype;
  a text := btrim(coalesce(p_args->>'alias','')); v text;
  target uuid; qz medverse_private.quizzes%rowtype; q record; selected integer;
begin
  if not medverse_private.verified() then return jsonb_build_object('error','Verified sign-in required'); end if;
  if not medverse_private.feature_allowed('rooms') then return jsonb_build_object('error','Study rooms are disabled'); end if;
  if p_action not in ('list','friends','blocked','create','join','snapshot','post','goal','schedule','leave','block','unblock','report','friend_request','friend_accept','friend_decline','remove_note','quiz_start','quiz_answer','quiz_close') then
    return jsonb_build_object('error','Unknown action'); end if;
  if p_action='list' then
    return jsonb_build_object('rooms',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'owner',x.owner_id=u))
      from medverse_private.rooms x join medverse_private.members m on m.room_id=x.id and m.user_id=u
      where not medverse_private.blocked(u,x.owner_id)), '[]'::jsonb));
  end if;
  if p_action='friends' then
    return jsonb_build_object('friends',coalesce((select jsonb_agg(jsonb_build_object(
      'id',case when f.requester=u then f.recipient else f.requester end,'status',f.status,'incoming',f.recipient=u))
      from medverse_private.friendships f where (f.requester=u or f.recipient=u)
      and f.status<>'declined' and not medverse_private.blocked(u,case when f.requester=u then f.recipient else f.requester end)), '[]'::jsonb));
  end if;
  if p_action='blocked' then
    return jsonb_build_object('targets',coalesce((select jsonb_agg(target_id) from medverse_private.blocks where user_id=u),'[]'::jsonb));
  end if;
  if p_action='snapshot' then
    select x.* into r from medverse_private.rooms x join medverse_private.members m on m.room_id=x.id and m.user_id=u
      where x.id::text=p_args->>'room' and not medverse_private.blocked(u,x.owner_id);
    if not found then return jsonb_build_object('error','Room unavailable'); end if;
    return jsonb_build_object('id',r.id,'title',r.title,'goal',r.goal,'scheduled_at',r.scheduled_at,'owner',r.owner_id=u,
      'code',case when r.owner_id=u and r.expires_at>now() then r.code::text else null end,
      'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'alias',m.alias))
        from medverse_private.members m where m.room_id=r.id and not medverse_private.blocked(u,m.user_id)), '[]'::jsonb),
      'notes',coalesce((select jsonb_agg(to_jsonb(n) order by n.created_at) from (
        select z.id,z.body,z.created_at,m.alias from medverse_private.notes z
        join medverse_private.members m on m.room_id=z.room_id and m.user_id=z.user_id
        where z.room_id=r.id and not z.hidden and not medverse_private.blocked(u,z.user_id)
        order by z.created_at desc limit 100) n),'[]'::jsonb),
      'quiz',(select jsonb_build_object('id',z.id,'ends_at',z.ends_at,'closed',z.closed or z.ends_at<=now(),
        'stem',qq.stem,'options',to_jsonb(qq.options),
        'answered',exists(select 1 from medverse_private.responses s where s.quiz_id=z.id and s.user_id=u),
        'result',case when z.closed or z.ends_at<=now() then
          (select s.correct from medverse_private.responses s where s.quiz_id=z.id and s.user_id=u) else null end)
        from medverse_private.quizzes z join public.questions qq on qq.id::text=z.question_id and qq.approved is true
        where z.room_id=r.id order by z.ends_at desc limit 1));
  end if;
  -- Serialize mutations by user, including failed join attempts.
  perform pg_advisory_xact_lock(hashtextextended(u::text,0));
  if (select count(*) from medverse_private.events where user_id=u and created_at>now()-interval '1 minute')>=20 then
    return jsonb_build_object('error','Rate limit reached. Try again later.'); end if;
  insert into medverse_private.events(user_id) values(u);
  delete from medverse_private.events where user_id=u and created_at<now()-interval '1 day';
  if p_action='unblock' then
    delete from medverse_private.blocks where user_id=u and target_id::text=p_args->>'target';
    return jsonb_build_object('ok',true);
  end if;
  if p_action in ('friend_request','friend_accept','friend_decline') then
    select user_id into target from medverse_private.members where user_id::text=p_args->>'target' and user_id<>u
      and room_id in (select room_id from medverse_private.members where user_id=u) limit 1;
    if not found or medverse_private.blocked(u,target) then return jsonb_build_object('error','Member unavailable'); end if;
    if p_action='friend_request' then
      if exists(select 1 from medverse_private.friendships where requester=target and recipient=u and status<>'declined') then
        return jsonb_build_object('error','Respond to the existing request'); end if;
      insert into medverse_private.friendships as f(requester,recipient) values(u,target)
        on conflict(requester,recipient) do update set status='pending' where f.status='declined';
    else
      update medverse_private.friendships set status=case when p_action='friend_accept' then 'accepted' else 'declined' end
        where requester=target and recipient=u and status='pending';
    end if;
    return jsonb_build_object('ok',true);
  end if;
  if p_action='create' then
    v:=btrim(coalesce(p_args->>'title',''));
    if char_length(a) not between 1 and 40 or char_length(v) not between 1 and 80 then return jsonb_build_object('error','Invalid title or alias'); end if;
    if (select count(*) from medverse_private.members where user_id=u)>=10 then return jsonb_build_object('error','Room limit reached'); end if;
    insert into medverse_private.rooms(owner_id,title) values(u,v) returning * into r;
    insert into medverse_private.members values(r.id,u,a);
    return jsonb_build_object('id',r.id);
  elsif p_action='join' then
    select * into r from medverse_private.rooms where code::text=lower(btrim(coalesce(p_args->>'code',''))) and expires_at>now() for update;
    if not found or medverse_private.blocked(u,r.owner_id) then return jsonb_build_object('error','Invitation unavailable'); end if;
    if char_length(a) not between 1 and 40 then return jsonb_build_object('error','Invalid alias'); end if;
    if exists(select 1 from medverse_private.members where room_id=r.id and user_id=u) then return jsonb_build_object('id',r.id); end if;
    if (select count(*) from medverse_private.members where room_id=r.id)>=8 or
       (select count(*) from medverse_private.members where user_id=u)>=10 then return jsonb_build_object('error','Room limit reached'); end if;
    insert into medverse_private.members values(r.id,u,a);
    return jsonb_build_object('id',r.id);
  end if;
  select x.* into r from medverse_private.rooms x join medverse_private.members m on m.room_id=x.id and m.user_id=u
    where x.id::text=p_args->>'room' and not medverse_private.blocked(u,x.owner_id) for update of x;
  if not found then return jsonb_build_object('error','Room unavailable'); end if;
  if p_action='post' then
    v:=btrim(coalesce(p_args->>'body',''));
    if char_length(v) not between 1 and 2000 then return jsonb_build_object('error','Invalid note'); end if;
    insert into medverse_private.notes(room_id,user_id,body) values(r.id,u,v);
  elsif p_action='goal' then
    v:=btrim(coalesce(p_args->>'goal',''));
    if r.owner_id<>u or char_length(v)>300 then return jsonb_build_object('error','Not permitted'); end if;
    update medverse_private.rooms set goal=v where id=r.id;
  elsif p_action='schedule' then
    if r.owner_id<>u then return jsonb_build_object('error','Not permitted'); end if;
    begin
      update medverse_private.rooms set scheduled_at=nullif(p_args->>'time','')::timestamptz where id=r.id;
    exception when invalid_datetime_format or datetime_field_overflow then
      return jsonb_build_object('error','Invalid schedule');
    end;
  elsif p_action='leave' then
    if r.owner_id=u then return jsonb_build_object('error','Room owner cannot leave'); end if;
    delete from medverse_private.members where room_id=r.id and user_id=u;
  elsif p_action in ('block','report') then
    select user_id into target from medverse_private.members where room_id=r.id and user_id::text=p_args->>'target' and user_id<>u;
    if not found then return jsonb_build_object('error','Member unavailable'); end if;
    if p_action='block' then
      insert into medverse_private.blocks values(u,target) on conflict do nothing;
    else
      v:=btrim(coalesce(p_args->>'reason',''));
      if char_length(v) not between 1 and 500 then return jsonb_build_object('error','Invalid report'); end if;
      insert into medverse_private.reports(reporter_id,target_id,room_id,reason) values(u,target,r.id,v);
    end if;
  elsif p_action='remove_note' then
    if r.owner_id<>u then return jsonb_build_object('error','Not permitted'); end if;
    update medverse_private.notes set hidden=true where room_id=r.id and id::text=p_args->>'note';
    insert into medverse_private.audit(actor_id,action,target) values(u,'hide_room_note',p_args->>'note');
  elsif p_action='quiz_start' then
    if r.owner_id<>u then return jsonb_build_object('error','Not permitted'); end if;
    if exists(select 1 from medverse_private.quizzes where room_id=r.id and not closed and ends_at>now()) then
      return jsonb_build_object('error','A quiz is already open'); end if;
    select id::text as id into q from public.questions where approved is true order by random() limit 1;
    if not found then return jsonb_build_object('error','No approved questions'); end if;
    insert into medverse_private.quizzes(room_id,question_id,ends_at) values(r.id,q.id,now()+interval '2 minutes');
  elsif p_action in ('quiz_answer','quiz_close') then
    select * into qz from medverse_private.quizzes where room_id=r.id order by ends_at desc limit 1 for update;
    if not found or qz.closed or qz.ends_at<=now() then return jsonb_build_object('error','Quiz closed'); end if;
    if p_action='quiz_close' then
      if r.owner_id<>u then return jsonb_build_object('error','Not permitted'); end if;
      update medverse_private.quizzes set closed=true where id=qz.id;
    else
      select answer_index,to_jsonb(options) as options into q from public.questions where id::text=qz.question_id and approved is true;
      if not found or coalesce(p_args->>'selected','') !~ '^[0-9]{1,3}$' then return jsonb_build_object('error','Invalid answer'); end if;
      selected:=(p_args->>'selected')::integer;
      if selected>=jsonb_array_length(q.options) then return jsonb_build_object('error','Invalid answer'); end if;
      insert into medverse_private.responses values(qz.id,u,selected,selected=q.answer_index) on conflict do nothing;
    end if;
  end if;
  return jsonb_build_object('ok',true);
end $$;
revoke all on function public.medverse_room_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.medverse_room_action(text,jsonb) to authenticated;
commit;
