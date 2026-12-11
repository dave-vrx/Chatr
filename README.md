# Chatr

**The social world that never sleeps.** A retro-inspired community chat concept with a modern social RPG layer.

> Current status: front-end prototype / local preview. Not production-ready for real accounts, persistent multi-user chat, moderation or voice/video.

## Included in this prototype

- Responsive dark neon interface for desktop, tablet and mobile
- Room discovery and local room switching
- Chat UI with local message rendering and reactions
- Slash-command effects: `/snowball`, `/hug`, `/love`, `/slap`, `/fireworks`, `/matrix`, `/ghost`, `/confetti`, `/dragon`, `/party`, `/sparkle`
- XP, levels, daily check-in, quests and local leaderboard concept
- Stardust wallet and cosmetic shop with local unlocks
- Profile and guestbook presentation
- LocalStorage persistence for this browser only
- Reduced-motion support

## Run locally

Open `index.html` in a browser, or serve this folder with any static HTTP server.

## GitHub Pages

1. Push the repository to GitHub.
2. In repository Settings → Pages, choose **Deploy from a branch**.
3. Select the default branch and `/(root)`.
4. Save and wait for the deployment.

A workflow can also be added later for automated deployment.

## Architecture required for a real multi-user launch

GitHub Pages serves static files only. It cannot host a trusted application server, database process, WebSocket server or WebRTC signalling service. The UI can remain on GitHub Pages, but the following production services are required:

- **Authentication:** a real identity provider; never treat a user-entered display name such as Dave as proof of ownership.
- **Authoritative profiles and economy:** server-validated roles, XP awards, inventory, currency, gifts, quest completion and moderation actions. Never trust client-side LocalStorage for balances or admin rights.
- **Realtime chat:** a hosted realtime database / WebSocket provider with room access rules, rate limits, reporting and moderation.
- **Voice/video:** WebRTC plus a reachable signalling service. Peer-to-peer media does not remove the need for signalling; group calls may need an SFU and TURN relay for reliability.
- **Persistence:** define a vetted database adapter before wiring any provider-specific SDK. Confirm the exact MantleDB product/API, retention, access control, rate limits and CORS behaviour before storing personal information.
- **Safety:** report/block controls, spam protection, content rules, age-appropriate safeguards and clear camera/microphone consent.

## Security notes

The prototype intentionally keeps all data local and labels actions as preview behaviour. Do not use it to collect real credentials or sensitive profile information. The owner account and privileged roles must be granted by a trusted backend or controlled deployment configuration, never by a client-side username comparison.

## License

MIT — see [LICENSE](LICENSE).
