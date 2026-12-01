-- Guestbook: a 20-second cooldown per visitor address instead of "3 per 10 minutes". An office or a mobile
-- carrier often puts many people behind one address, and they all shared that small limit.
-- Also emoji-friendly: lengths are counted in characters (one emoji is enough), and the zero-width joiner
-- is kept so joined emoji (👨‍💻, ❤️‍🔥) stay whole. Bidi controls and other invisible characters are still removed.
alter table public.guestbook drop constraint if exists guestbook_nick_check;
alter table public.guestbook add constraint guestbook_nick_check check (char_length(nick) between 1 and 32);
alter table public.guestbook drop constraint if exists guestbook_body_check;
alter table public.guestbook add constraint guestbook_body_check check (char_length(body) between 1 and 500);

create or replace function public.add_comment(p_nick text, p_text text)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  k text := public.client_key('comment');
  v_nick text;
  v_body text;
  found_row public.guestbook;
begin
  v_nick := regexp_replace(coalesce(p_nick, ''), '[\u0001-\u001f\u007f-\u009f​‌‎‏‪-‮⁦-⁩]', '', 'g');
  v_nick := btrim(regexp_replace(v_nick, '\s+', ' ', 'g'));
  v_body := regexp_replace(coalesce(p_text, ''), '[\u0001-\u0008\u000b-\u001f\u007f-\u009f​‌‎‏‪-‮⁦-⁩]', '', 'g');
  v_body := btrim(regexp_replace(v_body, '\n{3,}', E'\n\n', 'g'));
  if char_length(v_nick) not between 1 and 32 or char_length(v_body) not between 1 and 500 then
    raise exception 'bad_length';
  end if;
  if (v_nick || ' ' || v_body) ~* '(https?://|www\.|t\.me/|\m[[:alnum:]_-]+\.(com|net|org|ru|uz|io|me|xyz|top|info|site|online|shop|click|link|biz|club|pro)\M)' then
    raise exception 'links';
  end if;
  select * into found_row from guestbook g
  where lower(g.nick) = lower(v_nick) and lower(g.body) = lower(v_body) and g.created_at > now() - interval '1 day'
  limit 1;
  if found then
    return json_build_object('id', found_row.id, 'created_at', found_row.created_at);
  end if;
  if exists (select 1 from throttle where key = k and created_at > now() - interval '20 seconds') then
    raise exception 'slow_down';
  end if;
  if (select count(*) from throttle where key = k and created_at > now() - interval '1 day') >= 60
     or (select count(*) from guestbook where created_at > now() - interval '1 day') >= 300 then
    raise exception 'day_limit';
  end if;
  insert into throttle (key) values (k);
  insert into guestbook (nick, body, author) values (v_nick, v_body, k) returning * into found_row;
  return json_build_object('id', found_row.id, 'created_at', found_row.created_at);
end;
$$;

revoke all on function public.add_comment(text, text) from public, authenticated;
grant execute on function public.add_comment(text, text) to anon;
