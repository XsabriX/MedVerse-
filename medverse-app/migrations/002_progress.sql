-- DRAFT. Requires 001_study_rooms.sql and staging verification of existing schema.
begin;
create table medverse_private.rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  correct boolean not null default false,
  first_at timestamptz not null default now(),
  primary key(user_id,question_id)
);
alter table medverse_private.rewards enable row level security;
revoke all on medverse_private.rewards from public,anon,authenticated;
create function public.medverse_progress(p_action text,p_question text default null,p_answer integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); answer integer; opts jsonb; good boolean;
begin
  if not medverse_private.verified() then return jsonb_build_object('error','Verified sign-in required'); end if;
  if not medverse_private.feature_allowed('progress') then return jsonb_build_object('error','Progress rewards are disabled'); end if;
  if p_action='record' then
    select q.answer_index,to_jsonb(q.options) into answer,opts from public.questions q
      where q.id::text=p_question and q.approved is true;
    if not found or p_answer is null or p_answer<0 or p_answer>=jsonb_array_length(opts) then
      return jsonb_build_object('error','Invalid response'); end if;
    if not exists(select 1 from public.attempts a where a.user_id=u and a.question_id::text=p_question and a.selected_answer=p_answer) then
      return jsonb_build_object('error','Saved attempt required'); end if;
    good:=p_answer=answer;
    insert into medverse_private.rewards as existing(user_id,question_id,correct) values(u,p_question,good)
      on conflict(user_id,question_id) do update set correct=existing.correct or excluded.correct;
  elsif p_action<>'summary' then return jsonb_build_object('error','Unknown action');
  end if;
  return (select jsonb_build_object(
    'unique',count(*),'correct',count(*) filter(where correct),
    'xp',count(*)*10+count(*) filter(where correct)*5,
    'today',count(*) filter(where (first_at at time zone 'UTC')::date=(now() at time zone 'UTC')::date),
    'week',count(*) filter(where first_at>=date_trunc('week',now() at time zone 'UTC') at time zone 'UTC'))
    from medverse_private.rewards where user_id=u);
end $$;
revoke all on function public.medverse_progress(text,text,integer) from public,anon,authenticated;
grant execute on function public.medverse_progress(text,text,integer) to authenticated;
commit;
