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
- Live room presence based on channel presence, not invented member totals.
- Shared event generation and atomic event-tap resolution. Events include ship rats, chandeliers, message bottles, seagulls and treasure; the server chooses the winner and writes XP to the ledger.
- Database foundations for friends, Logbook entries, ShipMail, XP ledger and moderation roles.
- Nautical event styling and the Chatr boat identity.

## Important implementation status

The shared backend foundation is in place, but this is **not yet a completed full social network**. Friends UI, ShipMail UI, Logbook UI, room creation/private cabin workflows, full profile editing, moderation actions, XP/quest progression and the full historical rank/character system still need to be connected to database operations and tested. Voice/video still uses the public Jitsi test service and is not a production-grade private calling service.

The SQL owner role must be granted from the trusted Supabase SQL Editor. Never grant owner/admin privileges from a username or client-side PIN. Historical Lycos concepts are being rebuilt with original Chatr artwork and implementation, not copied proprietary assets.

## Local development

Serve this directory over HTTP/HTTPS. GitHub Pages publishes the static frontend; Supabase supplies authentication, persistence and real-time data.

## Creator

**Made by Dave-VR.**
