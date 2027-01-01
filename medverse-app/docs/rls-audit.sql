-- Read-only policy test. Run in the Supabase SQL editor as the project owner.
-- Simulates two verified identities without exposing identifiers or row contents.
-- This does not test email delivery or actual password sign-in.
do $audit$
declare
  a uuid; b uuid; who uuid; other uuid; original_role text:=current_user;
  expected_questions bigint; n bigint;
begin
  select id into a from auth.users where email_confirmed_at is not null order by created_at,id limit 1;
  select id into b from auth.users where email_confirmed_at is not null and id<>a order by created_at,id limit 1;
  if a is null or b is null then raise exception 'Two verified accounts are required'; end if;
  select count(*) into expected_questions from public.questions where approved is true;
  perform set_config('role','authenticated',true);
  foreach who in array array[a,b] loop
    other:=case when who=a then b else a end;
    perform set_config('request.jwt.claim.sub',who::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',who,'role','authenticated')::text,true);
    if auth.uid() is distinct from who then raise exception 'Identity simulation failed'; end if;
    select count(*) into n from public.questions where approved is true;
    if n<>expected_questions then raise exception 'Approved question access differs'; end if;
    select count(*) into n from public.profiles where id=other;
    if n<>0 then raise exception 'Cross-user profile access'; end if;
    select count(*) into n from public.attempts where user_id=other;
    if n<>0 then raise exception 'Cross-user attempt access'; end if;
    select count(*) into n from public.bookmarks where user_id=other;
    if n<>0 then raise exception 'Cross-user bookmark access'; end if;
    select count(*) into n from public.exam_sessions where user_id=other;
    if n<>0 then raise exception 'Cross-user session access'; end if;
  end loop;
  perform set_config('role',original_role,true);
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','',true);
  raise notice 'Two verified identities passed read isolation checks';
end
$audit$;
