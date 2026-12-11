# Chatr

**A live, nautical social harbour by Dave-VR.**

## Live backend

The site is now configured for live-only operation. Demo chat and browser-local identity must not be presented as real community activity.

1. Create a Supabase project.
2. Run [supabase/schema.sql](supabase/schema.sql) in the Supabase SQL Editor.
3. Copy the project's **Project URL** and **anon / publishable key** into `js/supabase-config.js`.
4. In Supabase Authentication, configure email sign-in and the redirect URL `https://dave-vrx.github.io/Chatr/`.
5. Create your Dave account, then promote it once from the SQL Editor:
   `update public.profiles set role='owner' where username='Dave';`
6. Enable Realtime for the `messages` and `room_events` tables if the SQL publication commands were not applied automatically.

**Never put a Supabase service-role key in browser JavaScript.** The anon/publishable key is designed for public clients and is constrained by Row Level Security.

## Included in this live foundation

- Email/password authentication backed by Supabase Auth.
- Shared profiles and a database-backed room directory.
- Live room messages using Supabase Realtime.
- Live room presence and member lists based on Supabase Realtime, not invented member totals.
- Public room directory, authenticated room creation and invite-only private cabins.
- Private cabin membership checks for room visibility, messages and event actions.
- Personal activity statistics backed by shared account records.
- Shared friend requests and accepted Shipmates lists.
- Member Logbooks with guestbook entries, profile pictures, and photo/video attachments.
- Private ShipMail with inbox, sent items, unread counts and read receipts.
- Crew rankings backed by shared XP, and editable member profiles/status.
- A Photo Wall showing media shared through Logbooks.
- Interest-based Clubs with member lists, topic threads and replies.
- Shared event generation and atomic event-tap resolution. Events include ship rats, chandeliers, message bottles, seagulls and treasure; the server chooses the winner and writes XP to the ledger.
- A deliberately ad-free, ship-themed interface inspired by classic Lycos-era browser chat, rebuilt with original Chatr identity and artwork, with five selectable nautical colour themes.
- Database-backed administrator roles, admin-only message deletion, right-click shortcuts for crew/messages/rooms, and live slash commands such as `/help`, `/me`, `/roll`, `/who`, `/hug`, `/snowball` and admin-only `/announce`.
- Server-enforced harbour event cooldown of one event per room per hour, with Realtime notifications so everyone in the room sees the same event.

## Important implementation status

The classic portal interface and the features listed above are now connected to Supabase. This is still not a complete recreation of every historical Lycos service: full moderation tooling, owner-managed club moderation, club media attachments, the complete historical ranks/character progression, and richer profile galleries remain future work. Voice/video still uses the public Jitsi test service and is not a production-grade private calling service. A full live browser click-through of every new screen has not yet been performed.

The SQL owner role must be granted from the trusted Supabase SQL Editor. Never grant owner/admin privileges from a username or client-side PIN. Historical Lycos concepts are being rebuilt with original Chatr artwork and implementation, not copied proprietary assets.

## Local development

Serve this directory over HTTP/HTTPS. GitHub Pages publishes the static frontend; Supabase supplies authentication, persistence and real-time data.

## Creator

**Made by Dave-VR.**
