-- Chatr live schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,username text unique not null check(username ~ '^[A-Za-z0-9_-]{3,20}$'),bio text not null default '',status_text text not null default '',role text not null default 'member' check(role in('owner','admin','moderator','helper','member')),xp bigint not null default 0,coins bigint not null default 0,created_at timestamptz not null default now(),last_seen_at timestamptz);
create table if not exists public.rooms(id uuid primary key default gen_random_uuid(),slug text unique not null,name text not null,description text not null default '',is_private boolean not null default false,created_by uuid references public.profiles(id),created_at timestamptz not null default now());
insert into public.rooms(slug,name) values('the-lobby','The Lobby'),('retro-arcade','Retro Arcade'),('late-night','Late Night'),('music-lounge','Music Lounge'),('the-garden','The Garden') on conflict(slug) do nothing;
create table if not exists public.messages(id bigint generated always as identity primary key,room_id uuid not null references public.rooms(id) on delete cascade,user_id uuid not null references public.profiles(id) on delete cascade,body text not null check(char_length(body) between 1 and 1000),created_at timestamptz not null default now());
create index if not exists messages_room_time on public.messages(room_id,created_at desc);
create table if not exists public.friendships(id uuid primary key default gen_random_uuid(),requester_id uuid not null references public.profiles(id) on delete cascade,addressee_id uuid not null references public.profiles(id) on delete cascade,status text not null default 'pending' check(status in('pending','accepted','blocked')),created_at timestamptz not null default now(),unique(requester_id,addressee_id),check(requester_id<>addressee_id));
create table if not exists public.logbook_entries(id bigint generated always as identity primary key,profile_id uuid not null references public.profiles(id) on delete cascade,author_id uuid not null references public.profiles(id) on delete cascade,body text not null check(char_length(body) between 1 and 1000),created_at timestamptz not null default now());
create table if not exists public.shipmail(id bigint generated always as identity primary key,sender_id uuid not null references public.profiles(id) on delete cascade,recipient_id uuid not null references public.profiles(id) on delete cascade,subject text not null default '',body text not null check(char_length(body) between 1 and 5000),read_at timestamptz,created_at timestamptz not null default now());
create table if not exists public.xp_ledger(id bigint generated always as identity primary key,user_id uuid not null references public.profiles(id) on delete cascade,amount integer not null,reason text not null,source_id text,created_at timestamptz not null default now(),unique(user_id,reason,source_id));
create table if not exists public.room_events(id uuid primary key default gen_random_uuid(),room_id uuid not null references public.rooms(id) on delete cascade,event_type text not null check(event_type in('ship_rat','chandelier','message_bottle','seagull','treasure')),status text not null default 'active' check(status in('active','won','expired')),taps_required int not null,tap_count int not null default 0,started_at timestamptz not null default now(),ends_at timestamptz not null,winner_id uuid references public.profiles(id),reward_xp int not null);
create table if not exists public.room_event_taps(id bigint generated always as identity primary key,event_id uuid not null references public.room_events(id) on delete cascade,user_id uuid not null references public.profiles(id) on delete cascade,tapped_at timestamptz not null default now());
alter table public.profiles enable row level security; alter table public.rooms enable row level security; alter table public.messages enable row level security; alter table public.friendships enable row level security; alter table public.logbook_entries enable row level security; alter table public.shipmail enable row level security; alter table public.xp_ledger enable row level security; alter table public.room_events enable row level security; alter table public.room_event_taps enable row level security;
create policy "profiles read" on public.profiles for select to authenticated using(true);
create policy "rooms read" on public.rooms for select to authenticated using(not is_private or created_by=auth.uid());
create policy "messages read" on public.messages for select to authenticated using(exists(select 1 from public.rooms r where r.id=room_id and(not r.is_private or r.created_by=auth.uid())));
create policy "messages send as self" on public.messages for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.rooms r where r.id=room_id and(not r.is_private or r.created_by=auth.uid())));
create policy "friendships read own" on public.friendships for select to authenticated using(requester_id=auth.uid() or addressee_id=auth.uid());
create policy "friendships request" on public.friendships for insert to authenticated with check(requester_id=auth.uid());
create policy "friendships respond" on public.friendships for update to authenticated using(addressee_id=auth.uid()) with check(addressee_id=auth.uid());
create policy "logbooks read" on public.logbook_entries for select to authenticated using(true);
create policy "logbooks sign" on public.logbook_entries for insert to authenticated with check(author_id=auth.uid());
create policy "shipmail private read" on public.shipmail for select to authenticated using(sender_id=auth.uid() or recipient_id=auth.uid());
create policy "shipmail send" on public.shipmail for insert to authenticated with check(sender_id=auth.uid());
create policy "xp private read" on public.xp_ledger for select to authenticated using(user_id=auth.uid());
create policy "events read" on public.room_events for select to authenticated using(true);
create policy "event taps read" on public.room_event_taps for select to authenticated using(true);
revoke update on public.profiles from authenticated; grant update(bio,status_text,last_seen_at) on public.profiles to authenticated;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ declare n text; begin n:=coalesce(new.raw_user_meta_data->>'username',split_part(new.email,'@',1)); insert into public.profiles(id,username) values(new.id,n); return new; end $$;
drop trigger if exists on_auth_user_created on auth.users; create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.maybe_spawn_room_event(p_room uuid) returns public.room_events language plpgsql security definer set search_path=public as $$ declare e public.room_events; begin if auth.uid() is null then raise exception 'Sign in required'; end if; perform pg_advisory_xact_lock(hashtext(p_room::text)); update public.room_events set status='expired' where room_id=p_room and status='active' and ends_at<now(); select * into e from public.room_events where room_id=p_room and status='active' and ends_at>now() limit 1; if e.id is not null then return e; end if; if random()>.22 then return null; end if; insert into public.room_events(room_id,event_type,taps_required,ends_at,reward_xp) values(p_room,(array['ship_rat','chandelier','message_bottle','seagull','treasure'])[1+floor(random()*5)::int],1+floor(random()*7)::int,now()+interval '25 seconds',25+floor(random()*76)::int) returning * into e; return e; end $$;
create or replace function public.tap_room_event(p_event uuid) returns jsonb language plpgsql security definer set search_path=public as $$ declare e public.room_events; ids uuid[]; winner uuid; begin if auth.uid() is null then raise exception 'Sign in required'; end if; select * into e from public.room_events where id=p_event for update; if e.id is null or e.status<>'active' or e.ends_at<now() then return jsonb_build_object('status','expired'); end if; insert into public.room_event_taps(event_id,user_id) values(p_event,auth.uid()); update public.room_events set tap_count=tap_count+1 where id=p_event returning * into e; if e.tap_count>=e.taps_required then select array_agg(user_id) into ids from public.room_event_taps where event_id=p_event; winner:=ids[1+floor(random()*array_length(ids,1))::int]; update public.room_events set status='won',winner_id=winner where id=p_event; insert into public.xp_ledger(user_id,amount,reason,source_id) values(winner,e.reward_xp,'Room event: '||e.event_type,p_event::text) on conflict do nothing; update public.profiles set xp=xp+e.reward_xp where id=winner; return jsonb_build_object('status','won','winner_id',winner,'reward_xp',e.reward_xp); end if; return jsonb_build_object('status','tapped','tap_count',e.tap_count,'taps_required',e.taps_required); end $$;
grant execute on function public.maybe_spawn_room_event(uuid) to authenticated; grant execute on function public.tap_room_event(uuid) to authenticated;
alter publication supabase_realtime add table public.messages; alter publication supabase_realtime add table public.room_events;

create policy "profile owner updates own fields" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());


-- Classic Harbour features: profile photos, Logbook media, public rooms and ShipMail.
alter table public.profiles add column if not exists avatar_url text;
alter table public.logbook_entries add column if not exists media_url text;
grant update(avatar_url) on public.profiles to authenticated;
grant update(status) on public.friendships to authenticated;
grant update(read_at) on public.shipmail to authenticated;
drop policy if exists "shipmail recipient marks read" on public.shipmail;
create policy "shipmail recipient marks read" on public.shipmail for update to authenticated using(recipient_id=auth.uid()) with check(recipient_id=auth.uid());
grant insert on public.rooms to authenticated;
drop policy if exists "rooms create public" on public.rooms;
create policy "rooms create public" on public.rooms for insert to authenticated with check(created_by=auth.uid() and is_private=false and char_length(name) between 2 and 32 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(description)<=180);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('chatr-media','chatr-media',true,26214400,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']) on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "chatr media public read" on storage.objects;
create policy "chatr media public read" on storage.objects for select using(bucket_id='chatr-media');
drop policy if exists "chatr media own upload" on storage.objects;
create policy "chatr media own upload" on storage.objects for insert to authenticated with check(bucket_id='chatr-media' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "chatr media own update" on storage.objects;
create policy "chatr media own update" on storage.objects for update to authenticated using(bucket_id='chatr-media' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='chatr-media' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "chatr media own delete" on storage.objects;
create policy "chatr media own delete" on storage.objects for delete to authenticated using(bucket_id='chatr-media' and (storage.foldername(name))[1]=auth.uid()::text);


-- Classic community clubs and message boards.
create table if not exists public.clubs (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique,
 name text not null check (char_length(name) between 2 and 48),
 description text not null default '' check (char_length(description) <= 240),
 created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.club_members (
 club_id uuid not null references public.clubs(id) on delete cascade,
 profile_id uuid not null references public.profiles(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key (club_id, profile_id)
);
create table if not exists public.club_posts (
 id bigint generated always as identity primary key,
 club_id uuid not null references public.clubs(id) on delete cascade,
 author_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check (char_length(title) between 2 and 120),
 body text not null check (char_length(body) between 1 and 4000),
 created_at timestamptz not null default now()
);
create table if not exists public.club_replies (
 id bigint generated always as identity primary key,
 post_id bigint not null references public.club_posts(id) on delete cascade,
 author_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 1500),
 created_at timestamptz not null default now()
);
create index if not exists club_posts_club_time on public.club_posts(club_id, created_at desc);
create index if not exists club_replies_post_time on public.club_replies(post_id, created_at);
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.club_posts enable row level security;
alter table public.club_replies enable row level security;
drop policy if exists "clubs read" on public.clubs;
create policy "clubs read" on public.clubs for select to authenticated using (true);
drop policy if exists "clubs create" on public.clubs;
create policy "clubs create" on public.clubs for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "club members read" on public.club_members;
create policy "club members read" on public.club_members for select to authenticated using (true);
drop policy if exists "club members join self" on public.club_members;
create policy "club members join self" on public.club_members for insert to authenticated with check (profile_id = auth.uid());
drop policy if exists "club members leave self" on public.club_members;
create policy "club members leave self" on public.club_members for delete to authenticated using (profile_id = auth.uid());
drop policy if exists "club posts read" on public.club_posts;
create policy "club posts read" on public.club_posts for select to authenticated using (true);
drop policy if exists "club posts create as member" on public.club_posts;
create policy "club posts create as member" on public.club_posts for insert to authenticated with check (
 author_id = auth.uid()
 and exists (select 1 from public.club_members m where m.club_id = club_posts.club_id and m.profile_id = auth.uid())
);
drop policy if exists "club replies read" on public.club_replies;
create policy "club replies read" on public.club_replies for select to authenticated using (true);
drop policy if exists "club replies create as member" on public.club_replies;
create policy "club replies create as member" on public.club_replies for insert to authenticated with check (
 author_id = auth.uid()
 and exists (
  select 1 from public.club_posts p
  join public.club_members m on m.club_id = p.club_id
  where p.id = club_replies.post_id and m.profile_id = auth.uid()
 )
);
grant select, insert on public.clubs to authenticated;
grant select, insert, delete on public.club_members to authenticated;
grant select, insert on public.club_posts to authenticated;
grant select, insert on public.club_replies to authenticated;
insert into public.clubs(slug,name,description) values
('retro-chatters','Retro Chatters','For fans of classic web chat, old-school rooms and internet nostalgia.'),
('music-exchange','Music Exchange','Share favourite tracks, discoveries and music talk.'),
('gaming-deck','Gaming Deck','A place for games, high scores and friendly competition.')
on conflict (slug) do nothing;
grant update(avatar_url) on public.profiles to authenticated;


-- Private cabins: room memberships gate room visibility, chat history, and room events.
create table if not exists public.room_members (
 room_id uuid not null references public.rooms(id) on delete cascade,
 profile_id uuid not null references public.profiles(id) on delete cascade,
 invited_by uuid references public.profiles(id) on delete set null,
 joined_at timestamptz not null default now(),
 primary key(room_id,profile_id)
);
create index if not exists room_members_profile_idx on public.room_members(profile_id,room_id);
alter table public.room_members enable row level security;
drop policy if exists "room members read own" on public.room_members;
create policy "room members read own" on public.room_members for select to authenticated using(profile_id=auth.uid());
drop policy if exists "room owner invites members" on public.room_members;
create policy "room owner invites members" on public.room_members for insert to authenticated with check (
 exists(select 1 from public.rooms r where r.id=room_id and r.created_by=auth.uid())
);
drop policy if exists "room members leave own" on public.room_members;
create policy "room members leave own" on public.room_members for delete to authenticated using(profile_id=auth.uid());
grant select,insert,delete on public.room_members to authenticated;

drop policy if exists "rooms read" on public.rooms;
create policy "rooms read" on public.rooms for select to authenticated using (
 not is_private or created_by=auth.uid()
 or exists(select 1 from public.room_members m where m.room_id=rooms.id and m.profile_id=auth.uid())
);
drop policy if exists "rooms create public" on public.rooms;
create policy "rooms create public" on public.rooms for insert to authenticated with check (
 created_by=auth.uid() and char_length(name) between 2 and 32
 and char_length(description)<=180 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
);
drop policy if exists "messages read" on public.messages;
create policy "messages read" on public.messages for select to authenticated using (
 exists(select 1 from public.rooms r where r.id=room_id and (
  not r.is_private or r.created_by=auth.uid()
  or exists(select 1 from public.room_members m where m.room_id=r.id and m.profile_id=auth.uid())
 ))
);
drop policy if exists "messages send as self" on public.messages;
create policy "messages send as self" on public.messages for insert to authenticated with check (
 user_id=auth.uid() and exists(select 1 from public.rooms r where r.id=room_id and (
  not r.is_private or r.created_by=auth.uid()
  or exists(select 1 from public.room_members m where m.room_id=r.id and m.profile_id=auth.uid())
 ))
);
drop policy if exists "events read" on public.room_events;
create policy "events read" on public.room_events for select to authenticated using (
 exists(select 1 from public.rooms r where r.id=room_id and (
  not r.is_private or r.created_by=auth.uid()
  or exists(select 1 from public.room_members m where m.room_id=r.id and m.profile_id=auth.uid())
 ))
);
drop policy if exists "event taps read" on public.room_event_taps;
create policy "event taps read" on public.room_event_taps for select to authenticated using (
 exists(select 1 from public.room_events e join public.rooms r on r.id=e.room_id where e.id=event_id and (
  not r.is_private or r.created_by=auth.uid()
  or exists(select 1 from public.room_members m where m.room_id=r.id and m.profile_id=auth.uid())
 ))
);
create or replace function public.maybe_spawn_room_event(p_room uuid)
returns public.room_events language plpgsql security definer set search_path=public as $$
declare e public.room_events;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if not exists(select 1 from public.rooms r where r.id=p_room and (
  not r.is_private or r.created_by=auth.uid()
  or exists(select 1 from public.room_members m where m.room_id=r.id and m.profile_id=auth.uid())
 )) then raise exception 'You are not a member of this cabin'; end if;
 perform pg_advisory_xact_lock(hashtext(p_room::text));
 update public.room_events set status='expired' where room_id=p_room and status='active' and ends_at<now();
 select * into e from public.room_events where room_id=p_room and status='active' and ends_at>now() limit 1;
 if e.id is not null then return e; end if;
 if random()>.22 then return null; end if;
 insert into public.room_events(room_id,event_type,taps_required,ends_at,reward_xp)
 values(p_room,(array['ship_rat','chandelier','message_bottle','seagull','treasure'])[1+floor(random()*5)::int],
 1+floor(random()*7)::int,now()+interval '25 seconds',25+floor(random()*76)::int)
 returning * into e;
 return e;
end $$;
create or replace function public.tap_room_event(p_event uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare e public.room_events; ids uuid[]; winner uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 select * into e from public.room_events where id=p_event for update;
 if e.id is null or e.status<>'active' or e.ends_at<now() then return jsonb_build_object('status','expired'); end if;
 if not exists(select 1 from public.rooms r where r.id=e.room_id and (
  not r.is_private or r.created_by=auth.uid()
  or exists(select 1 from public.room_members m where m.room_id=r.id and m.profile_id=auth.uid())
 )) then raise exception 'You are not a member of this cabin'; end if;
 insert into public.room_event_taps(event_id,user_id) values(p_event,auth.uid());
 update public.room_events set tap_count=tap_count+1 where id=p_event returning * into e;
 if e.tap_count>=e.taps_required then
  select array_agg(user_id) into ids from public.room_event_taps where event_id=p_event;
  winner:=ids[1+floor(random()*array_length(ids,1))::int];
  update public.room_events set status='won',winner_id=winner where id=p_event;
  insert into public.xp_ledger(user_id,amount,reason,source_id)
  values(winner,e.reward_xp,'Room event: '||e.event_type,p_event::text) on conflict do nothing;
  update public.profiles set xp=xp+e.reward_xp where id=winner;
  return jsonb_build_object('status','won','winner_id',winner,'reward_xp',e.reward_xp);
 end if;
 return jsonb_build_object('status','tapped','tap_count',e.tap_count,'taps_required',e.taps_required);
end $$;
grant execute on function public.maybe_spawn_room_event(uuid) to authenticated;
grant execute on function public.tap_room_event(uuid) to authenticated;
-- Rate-limit harbour events to one per room per hour.
create index if not exists room_events_hourly_lookup
on public.room_events(room_id, started_at desc);

create or replace function public.maybe_spawn_room_event(p_room uuid)
returns public.room_events
language plpgsql security definer set search_path=public as $$
declare
 e public.room_events;
 last_event timestamptz;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if not exists(select 1 from public.rooms r where r.id=p_room and (
  not r.is_private or r.created_by=auth.uid()
  or exists(select 1 from public.room_members m where m.room_id=r.id and m.profile_id=auth.uid())
 )) then raise exception 'You are not a member of this cabin'; end if;
 perform pg_advisory_xact_lock(hashtext(p_room::text));
 update public.room_events set status='expired'
 where room_id=p_room and status='active' and ends_at<now();
 select * into e from public.room_events
 where room_id=p_room and status='active' and ends_at>now()
 order by started_at desc limit 1;
 if e.id is not null then return e; end if;
 select max(started_at) into last_event from public.room_events where room_id=p_room;
 if last_event is not null and last_event>now()-interval '1 hour' then return null; end if;
 insert into public.room_events(room_id,event_type,taps_required,ends_at,reward_xp)
 values(p_room,(array['ship_rat','chandelier','message_bottle','seagull','treasure'])[1+floor(random()*5)::int],
 1+floor(random()*7)::int,now()+interval '25 seconds',25+floor(random()*76)::int)
 returning * into e;
 return e;
end $$;
grant execute on function public.maybe_spawn_room_event(uuid) to authenticated;

-- Admin capability used by the right-click moderation menu.
create or replace function public.is_chatr_admin()
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','owner'));
$$;
revoke all on function public.is_chatr_admin() from public;
grant execute on function public.is_chatr_admin() to authenticated;
grant delete on public.messages to authenticated;
drop policy if exists "admins delete messages" on public.messages;
create policy "admins delete messages" on public.messages
for delete to authenticated using(public.is_chatr_admin());
