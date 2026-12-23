# Cogito 1.1.3

A Polish-language turn-based strategy game built with Three.js for one or two players. Requires WebGL 2. To win, hold the central Observatory for two full rounds or have the higher score at the end of round 12.

## Modes

- **New game** lets you pick two players on one device or a computer opponent. In local play the turn order is random; in solo play the human goes first. Playing against the computer does not need a game server.
- **Online game** lets you create a room. The host picks the map and a faction and shares the code with the other player. The opponent picks a different faction, enters the code and joins. The host goes first. A room admits only the second player, with no spectators.
- **Classic map** keeps the original layout. Clicking its name switches to a random symmetric terrain layout that keeps the resource deposits, academies and the road to the centre.

The available factions are Mathematicians, Geographers, Biologists, Physicists, Chemists and Astronomers. The help menu explains movement, combat and scoring. The pause menu has a "Poddaj się" (Resign) button that ends the match. Drag to pan the board. Use the mouse wheel or two fingers to zoom. N selects the next unit, Escape closes a window or cancels a selection.

## Map and animations

In solo play, after you end your turn you see the computer's visible actions. Space or the "Pomiń" (Skip) button jumps to the summary. You can switch between 1× and 2× speed, move the camera and stop following. The game saves the turn result before the animation starts. In online play the server sends the current board view without a replay of the opponent's turn.

| Key | Action |
| --- | --- |
| WASD, Q / E | Pan and rotate the map |
| H, O, F | Capital, Observatory, selected tile |
| M | Minimap. Tap a spot to go there |
| T | Threats from visible enemies. Select an enemy unit to limit the view to its range |
| N, Escape | Next ready unit, close or cancel a selection |

A red outline marks the current attack range. Orange hatching shows the estimated range after a move on known terrain, at the opponent's base mobility. A double outline marks several enemies. Hold a finger on a move tile or hover over it with the mouse to see the route and its cost.

In the settings of the main menu and the pause menu you can change the music, effects and ambient volume, graphics quality, bot speed, animations, camera following, screen shake, numbers and lighting. The browser stores your preferences under the key `cogito-settings-1`. Sounds are generated locally with Web Audio after the first interaction. The system's reduced-motion setting turns off automatic turn playback.

The time of day changes as the rounds go by. An academy has five visual stages, based on the sum of its level and the number of finished buildings. The economic level still goes up to three at most.

## Economy and research

Click the light bulb to check income, extract resources, trade and build. Two extractions raise the academy's level. Besides the income increase, choose 3 KP (knowledge points) at once or 1 extra KP per turn. After an extraction, for 2 KP and the matching resource you can build a laboratory or a garden. A laboratory produces knowledge, a garden heals your own units. When an academy is captured, its buildings and permanent bonuses pass to the new owner.

There are four fields of research with four studies each. The first one unlocks two intermediate studies. Both are required to learn the last one.

## Running locally

Requires Node.js 24 and npm. In PowerShell, run this in the project folder:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the address Vite prints. A local in-memory SQLite adapter keeps rooms until the server restarts. To test a connection, use two browser profiles. Different ports, domains or browsers keep separate saves.

## Data and server

- The local save `cogito-v1` supports versions 0.1 and 0.2. Older games keep the classic map and get an empty storehouse.
- A separate entry `cogito-room` stores the code and the private key of the last online session. Players should share only the code. Without the saved key, a seat cannot be recovered. A new room replaces the previous entry.
- The server checks the seat's identity, the state version and that each action is legal. Until the game ends, each client receives only the part of the map its player can see. The waiting player watches the board from their own side and checks for updates every 3.5 seconds; the active player checks every 8 seconds, so a resignation shows up during their turn. Either player can resign at any time, also during the opponent's turn. A room nobody joined expires after 1 hour, a started room after 24 hours without an action. Expired records are deleted when the next room is created.
- The room API allows 240 requests a minute and 8 new rooms per 10 minutes from one client, and answers 429 above that. The limits are kept in memory per server process. `scripts/serve.mjs` takes the client address from `X-Forwarded-For`, which Caddy sets.
- Deployment needs a Worker with a D1 database bound as DB and the migration from the drizzle folder. Static hosting alone cannot run rooms. `npm.cmd run db:generate` creates new migrations after a schema change.

## Self-hosting on a VPS

The game is also live at https://cogito.igorjoz.com, served from a VPS without Cloudflare. `scripts/serve.mjs` runs the built Worker on Node with a file-based SQLite database instead of D1. At startup it applies the migrations from the drizzle folder that have not run yet, so rooms survive a restart.

```bash
npm ci && npm run build
node scripts/serve.mjs   # PORT=3040, HOST=127.0.0.1, DB_FILE=data/cogito.db by default
```

On the server, the systemd unit `cogito.service` runs the process as `ubuntu`. Caddy proxies `cogito.igorjoz.com` to `127.0.0.1:3040` and handles HTTPS. The site block is in `/etc/caddy/igorjoz.caddy`. To deploy a change, run:

```bash
npm run build && sudo systemctl restart cogito
```

## Tests and release

- `npm.cmd test` checks the rules, 500 maps and 120 simulations between factions.
- `npm.cmd run e2e` runs Playwright in Chrome. The tests cover controls, the economy, victory, solo play and a room with two sessions.
- `npm.cmd run build` builds the frontend and the Worker module in dist/server/index.js. `node scripts/check.mjs` tests the built Worker with local SQLite, the assets and a full match through the API.
