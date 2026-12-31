# Midnight Island

A two-player New Year 2027 greeting. The browser renders the island with WebGL 2 and the players connect over WebSockets. Run locally with Node.js or deploy the site and its live room function on Vercel.

## Deploy on Vercel

1. In [New Project](https://vercel.com/new), import `shiv4n9/happy-new-year27` and set **Project Name** to `happiee-new-year-cutiepie`. Select **Other** for the framework and keep the repository root. The included configuration enables Fluid compute and runs `npm run build` to create `dist`. Use Node.js 24.
2. In the project's **Storage** tab, connect a **Private** [Vercel Blob](https://vercel.com/docs/vercel-blob/private-storage) store to Production. The SDK uses the connected store's `BLOB_STORE_ID` and Vercel's OIDC credentials, or `BLOB_READ_WRITE_TOKEN` if configured. Do not use a public store.
3. Connect [Upstash for Redis](https://vercel.com/marketplace/upstash/upstash-kv) in Mumbai (`bom1`), the same region as the function. Check that Production has `REDIS_URL` or `KV_URL` containing the native TLS connection string starting with `rediss://`. If not, add `REDIS_URL` from Upstash's Redis connection details. The HTTPS REST URL and REST token are not substitutes.
4. For a personal deployment, set `ISLAND_CREATE_CODE` to a private value in **Settings > Environment Variables**. This restricts new island creation; the guest doesn't need the code. Without it, anyone visiting the site can create islands using your storage. Never put these values in Git or in browser code.
5. Redeploy Production after connecting storage or changing variables. In **Settings > Domains**, confirm `happiee-new-year-cutiepie.vercel.app` is assigned to Production. If it isn't, add that domain if available. The project name alone doesn't reserve it.
6. Open the production site's `/api/live` endpoint. `configured: true` checks the environment, not the provider connections. Open the site, load your private draft, create an island, and try the guest link in a second browser. Test chat and a game together for more than five minutes before sharing. Send only the `#join=` link, never the `#home=` address.

The local draft, saved rooms and video are excluded from deployments. A new deployment does not import an existing local room. Load the draft on the hosted site before creating a room there.

Vercel serves the static assets and routes `/live` to the Node WebSocket function. The saved profile, creator key, letter and photos are stored in a private Blob. Redis coordinates active seats, the current game and unrevealed wishes between workers; chat uses Pub/Sub without a stored history. A browser that reconnects can resume its seat. A visit expires after about two minutes without updates. Check the providers' usage limits, especially during real-time games. Use separate storage for any Preview or Development deployment.

## Start locally

With Node.js 22 or newer, run `npm ci` and then `npm start`. Open [Midnight Island](http://127.0.0.1:3000).

- **Preview solo** explores the island with sample names and illustrated postcards without saving a room.
- **Load wish** reads a private JSON draft from your device into the current page. It fills both **Preview solo** and **Create our island**. Use `names` (two strings), `letter` (up to 1,200 characters) and optional `nicknames` (two lists of up to four names each), creator first. Keep `wish.local.json` outside `public`; it is ignored by Git. Only creating the island sends the draft to the server.
- Under **Our nicknames**, the first nickname for each person appears in the letter and fireworks. Extra nicknames become optional chat buttons for the other player. Real names still identify players. Leave the fields blank to use real names throughout.
- **Create our island** takes two names, a letter, and up to six optional photos. Photos are cropped to squares and resized in the browser. Bookmark your creator address. Send **Copy invite link**, not your own address. Try the invite in another tab to play both parts locally.
- Use WASD, arrows, the touch joystick, or tap the ground to walk. Drag to turn. The hands button lets you walk together or separately. **Explore** (`M`) takes both players to any activity. Press `E` near a stop, `T` for chat, or `Esc` to return.
- Follow the winged key to start **The 13th Chime**. Solve a riddle, catch six fireflies and repeat a lantern melody. The lights work with sound off. Both players share progress; the key resumes the adventure if you leave for another activity.
- Each player can seal a wish. The first wish stays on the server until the second arrives. When alone, you can explicitly choose a reply from the island instead. Wishes are held in memory for the visit, not saved to the profile. Use the camera to keep the reveal.
- Tap the sky to set off fireworks, twice quickly for a heart. Tap during the dance for an extra twirl. **You or me?** deals five different questions on replay.
- The shared countdown starts ten seconds before January 1, 2027 in the creator's time zone. Select the clock and **Celebrate now** to play it at any time. The camera button downloads a PNG.

## Moonlight Arcade

Choose **Arcade** on the welcome screen for solo play, or **Explore > Moonlight Arcade** on your island. In a shared room, pick a game and both press **I'm ready**. If only one person is connected, the computer fills the second seat for competitive games.

- **Starwake Sprint:** use the on-screen arrows, left/right keys or A/D to change lanes. Collect gold stars for speed, dodge red buoys and race to the finish.
- **Lunar Rally:** protect the bottom goal with your paddle. Drag, move the mouse, or use the arrow keys. Aim with the edges of the paddle. First to three wins.
- **Perfect Pairs:** find six pairs using your photos and illustrated cards. Flip one each per turn, or both yourself when alone. Try to finish in six turns.

Use **Play again** for a rematch or **Back to games** to switch games. Your island keeps the best star count, longest rally and fewest turns during the visit. The automatic midnight countdown still takes priority.

## Play from two devices

An address starting with `127.0.0.1` or `localhost` works only on the same computer.

- **Trusted local network:** start the server with `$env:HOST='0.0.0.0'; npm start` in PowerShell. Open it using the computer's LAN address instead of localhost before copying an invite.
- **Different networks:** use the Vercel instructions above or deploy `public`, `lib`, `server.js`, `package.json`, and `package-lock.json` on a single Node host with HTTPS, not a static file host. Install with `npm ci --omit=dev`, start with `npm start`, and set `HOST=0.0.0.0` and the host's `PORT` (default `3000`). The proxy must preserve the host and support WebSocket upgrades at `/live`. Create the island on that host.

Treat both links as private. Anyone with a guest link can claim the guest spot. Only the creator link can edit or delete the island. Names, nicknames, letters and photos are saved on the server, not end-to-end encrypted. For the standalone Node server, use a private persistent directory outside the web root (`ISLANDS_DIR`, default `.islands`). Do not publish this directory, a private wish file or the reference video. To remove a saved island, open the creator's party button, then **Edit > Delete island**.

Chat is live only. In standalone mode active positions and shared activities are held in memory and reset after both players have been away for two minutes or the process restarts.

Run `npm test` for the room, activity and countdown tests. Set `TEST_REDIS_URL` to an isolated test database to exercise the worker handoff test against Redis instead of the in-memory adapter.
