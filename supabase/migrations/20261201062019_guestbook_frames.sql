-- Special frames for guestbook comments, chosen by the site owner.
-- Set only with SQL as the owner (e.g. update guestbook set frame = 'angel' where id = ...);
-- the public add_comment function never writes this column.
alter table public.guestbook
  add column if not exists frame text check (frame in ('angel'));

-- list_comments now also returns the frame (the return type changes, so the function is recreated)
drop function if exists public.list_comments(integer);

create function public.list_comments(p_limit integer default 200)
returns table(id bigint, created_at timestamptz, nick text, body text, frame text)
language sql
stable
security definer
set search_path = public
as $$
  select g.id, g.created_at, g.nick, g.body, g.frame
  from guestbook g
  where not g.hidden
  order by g.created_at desc
  limit least(greatest(coalesce(p_limit, 200), 1), 500);
$$;

revoke all on function public.list_comments(integer) from public;
grant execute on function public.list_comments(integer) to anon, service_role;
