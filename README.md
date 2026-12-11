# Chatr

**A friendly retro-inspired social chat and community RPG.**

**Made by Dave-VR.**

## Current build

Chatr is a static GitHub Pages application. This build includes:
- Responsive layout with a softer, higher-contrast light theme.
- Browser-local username registration and logout.
- Room navigation, message composer, emoji picker, reactions and slash-command visual effects.
- XP, quests, daily check-in, stardust and cosmetic shop stored in the current browser.
- Embedded room-based group audio/video calls using the Jitsi Meet IFrame API.
- Microphone and camera start muted; participants explicitly enable either control.

## Run locally

Serve this directory over HTTP or HTTPS. Camera and microphone permissions require a secure context (HTTPS or localhost).

## GitHub Pages

The repository includes a GitHub Actions Pages workflow. Push changes to `main`; the workflow publishes the repository root.

## Important service and security boundaries

This repository is a static frontend. The username registration is a local browser profile, not a secure account: there is no password, account recovery, cross-device sync, or protection against another person claiming the same username on another browser. Chat messages, XP, quests, and shop balances are not yet synchronized between visitors and can be modified in browser storage.

Group calls use the public `meet.jit.si` deployment through the official Jitsi IFrame API. Everyone joining the same Chatr room is directed to the same public conference name. This is suitable for integration testing, not a production privacy or availability guarantee. Jitsi explicitly says meet.jit.si is for testing integrations and not intended as a production application service. For production, use Jitsi as a Service or a controlled deployment, and add authenticated room access.

The website does not receive camera or microphone media directly; the embedded meeting handles those permissions. The call joins with audio and video muted. A participant must choose to unmute or enable the camera. Browser permission prompts are controlled by the browser and the user. On meet.jit.si, the first person creating a room must sign in to Jitsi; later participants can join as guests. The Chatr username does not sign the host into Jitsi.

For a real public launch, add a trusted backend for identity, synchronized chat, role permissions, XP/economy validation, moderation, and private room access. Never grant owner/admin rights based only on a username stored in browser code.

## Creator

Made by **Dave-VR**.

[executed on device: DAVE (a552ea09-d104-44a2-8e52-338320694a14)]