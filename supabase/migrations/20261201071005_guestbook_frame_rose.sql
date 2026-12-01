-- a second owner-given frame: 'rose'
alter table public.guestbook drop constraint if exists guestbook_frame_check;
alter table public.guestbook add constraint guestbook_frame_check check (frame in ('angel', 'rose'));
