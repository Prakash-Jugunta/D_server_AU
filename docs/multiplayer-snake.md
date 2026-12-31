# Multiplayer Snake

Design for The Lobby's live Snake rooms. Single-player Snake stays on the Game tab; this document covers the shared-grid multiplayer mode.

## Research

Popular games and the pieces worth keeping for a Discord friends group:

| Source | What it does | What we take |
| --- | --- | --- |
| [Slither.io](https://en.wikipedia.org/wiki/Slither.io) | Continuous arena, hundreds of players, die on another snake's body (not yourself), death drops brighter pellets, wall death drops nothing, live length leaderboard | Death-to-food, live scoreboard, distinct colors and name labels. Skip boost/mass drain and 500-player servers. |
| [Snake.io](https://snake.io/blog/how-to-play-snake-io-a-quick-guide-on-how-to-be-the-best-slither-master/) and [party tournaments](https://snake.io/blog/how-to-host-your-own-snake-io-tournament-with-friends/) | Same eat-and-crash loop; friends use a lobby code; tournament rules include **Last Snake Standing** and **Length Master** (longest / highest score in a time limit) | Private 6-character codes, last-standing and timed modes, rematch with friends |
| [Google AI Challenge Tron / Snakes (2010)](https://singularityhub.com/2010/02/05/google-challenges-you-to-a-game-of-tron/) | Grid movement, trails are walls, simultaneous crash is a draw | Grid ticks, simultaneous collision resolution, head-on kills both |
| Classic light-cycle / Tron variants | 2–8 riders, arena grows with player count, late joiners watch, last rider wins | Room cap around 8, grid scales with the field, spectators after death or late join |
| [Gambetta: entity interpolation](https://gabrielgambetta.com/entity-interpolation.html) | Authoritative server, fixed timestep, clients interpolate other entities between snapshots | Server tick, snapshot broadcast, client interpolation |
| [Gambetta: prediction](https://gabrielgambetta.com/client-side-prediction-server-reconciliation.html) | Local prediction hides latency | Optional later; grid Snake at ~120 ms is playable with interpolation alone |
| [Colyseus netcode](https://docs.colyseus.io/netcode) / typical input queues | Clients send intent; server queues inputs, caps floods, steps a fixed `dt` | Input-only clients, per-player queue of 2, rate limits |

Slither-style continuous steering is a poor fit here: the existing Lobby game is a 20×15 grid with arrows/WASD and a D-pad, members play on phones, and Render + Vercel already use a simple JSON WebSocket for Connect Four. A **server-authoritative grid** keeps collisions fair, works on mobile, and reuses the current drawing style.

## Chosen rules

### Rooms and joining

- Rooms have a 6-character code (same alphabet as Connect Four: no `0/O/1/I`).
- **Private** rooms: join by code only.
- **Public** rooms: listed for **quick join**. Quick join picks a waiting public room with a free seat, otherwise creates one.
- Cap: **8 players** per room. A Discord night rarely needs more, and 8 snakes still fit a phone screen.
- One live seat per Discord account. Creating or joining another room leaves the previous one.
- Host starts the match. Need at least **2 seated players**.
- **3-2-1 countdown**, then the first tick.
- Late joiners **spectate** the current round and take a seat for the next one if a slot is free.
- After results, the host can **rematch** (same settings, everyone ready again). Anyone may leave.

### Arena

Grid size grows with the starting field so 8 snakes are not stacked on the single-player 20×15 board:

| Players at start | Grid |
| --- | --- |
| 2 | 24×18 |
| 3–4 | 28×21 |
| 5–6 | 32×24 |
| 7–8 | 36×27 |

Each snake starts length 3, facing inward from a reserved spawn with empty space ahead. Spawns are spread around the rim.

### Movement and input

- Server tick: **120 ms** normal, **90 ms** fast (host setting).
- Clients send **direction changes only** (`UP`/`DOWN`/`LEFT`/`RIGHT`) with a rising sequence number.
- Each snake has an **input queue of 2**. A turn that arrives between ticks is kept; a third queued turn is dropped. That matches the single-player feel of buffering one extra turn without letting a client flood 180s.
- **No 180-degree reverse** relative to the last committed or queued direction.
- If the queue is empty, the snake keeps its current heading (classic Snake).

### Collisions

Resolved **after every snake has chosen its next head**, so order of players cannot decide a crash.

- Hitting a **wall**, **your own body**, or **any other snake's body** kills you.
- The **tail cell is free** if that snake is not eating this tick (same rule as single-player).
- **Head-on** (two or more heads enter the same cell, or two snakes swap cells): **everyone involved dies**. Longer-snake-wins is a Slither habit; on a small grid it rewards farming and feels unfair in a friends match. Tron / light-cycle rules treat a mutual crash as a mutual loss.
- **Spawn protection**: 10 ticks (~1.2 s). During protection you still move and eat, you do not die from bodies, and other snakes treat your body as solid. Walls still kill, so protection is not a free ride off the map.
- A disconnected snake keeps moving for an **8 second grace**. If the player reconnects, they resume. After grace, the snake dies and drops food.

### Food and score

- Regular food: **+1 length, +10 score**. Target count is `2 + playerCount` on the board.
- **Bonus food** appears about every 40 ticks, lasts 25 ticks, **+3 length, +30 score**. One at a time.
- When a snake dies, each body cell becomes regular food (capped so a huge snake cannot fill the board). Wall deaths still drop food here: unlike Slither.io's huge map, a small grid needs the leftover mass so the round stays interesting.
- Kill credit: if you die by hitting snake B's body, B gets a kill. Head-on, wall, and self deaths credit nobody.

### Modes

- **Last snake standing** (default): round ends when one or zero snakes remain. Last alive wins. If the last snakes die on the same tick, highest score among them wins; equal scores are a draw.
- **Timed**: **90 seconds**. Highest score wins. Tie-break: longer snake, then draw.

A hard cap of 4 minutes ends a stalled last-standing round the same way as timed mode.

### During and after a match

- Live scoreboard: name, length, score, kills, alive/dead.
- Kill feed: last several deaths.
- Dead players and late joiners **spectate** the same board.
- Results screen: placement, score, kills, winner. Host rematch.

### Safety and room lifetime

- JSON parse errors reply with `{type:"error"}` and keep the socket open.
- Max message size 2 KiB. About 20 messages per second per connection.
- Names and avatars come from the stored `lobby_users` row. The socket never writes profile fields.
- Empty rooms expire after 30 seconds. Waiting rooms idle for 15 minutes. Finished rooms idle for 10 minutes.
- AFK: no direction or ping for 25 seconds during a match kills that snake.
- Admins can list and close Snake rooms; players get a `room_closed` message.

## Netcode

```
client                         server
  |  dir + seq  ------------>  queue (max 2), ignore reverse / stale seq
  |                            every 120 ms: apply one input, step, collide
  |  snapshot  <-------------  tick, snakes, food, scores, feed
  |  interpolate previous -> current over the tick interval
```

The server is the only simulation. Clients never report positions. Snapshots are full state: with 8 snakes the payload stays small, so delta compression is unnecessary.

Interpolation draws snakes one tick in the past and lerps cell centers. That removes the 120 ms hop without client-side prediction. Prediction would need shared engine code in TypeScript and reconciliation; it is left out on purpose.

## Protocol

Connect: `GET /api/snake/session` (cookie auth) returns `{ token, wsUrl, discordId }`. Open `wsUrl?token=...` on `/ws/snake`.

Client → server:

| type | fields | when |
| --- | --- | --- |
| `create` | `visibility` (`public`/`private`), `mode`, `speed` | not in a room |
| `join` | `code` | not in a room |
| `quick_join` | | not in a room |
| `list` | | lobby browser |
| `ready` | `ready` boolean | waiting |
| `settings` | `mode`, `speed` | host, waiting |
| `start` | | host, waiting, ≥2 players |
| `dir` | `dir`, `seq` | playing, alive |
| `rematch` | | host, finished |
| `leave` | | any |
| `ping` | | any |

Server → client:

| type | purpose |
| --- | --- |
| `hello` | authenticated Discord id |
| `rooms` | public waiting rooms |
| `room` | lobby / results snapshot |
| `state` | in-match snapshot |
| `kill` | one feed line (also included in `state.feed`) |
| `results` | end of round |
| `error` | safe message, connection stays up |
| `room_closed` | admin or expiry |
| `pong` | ping reply |

## Persistence

- `leaderboard_entries` with `game_key = snake`: win / loss / draw, same scoring as Connect Four (win 3, draw 1).
- Flyway V3: `snake_matches`, `snake_match_players`, `snake_high_scores`.
- High score is the best in-match score for that user.

## Why this set

A friends group needs short rounds, readable rules, and phones. Last-standing plus timed covers the two Snake.io tournament formats. Grid ticks and input queues reuse the existing Snake controls. Authoritative snapshots avoid the Connect Four issues already seen in this repo (unparsed JSON, concurrent sends, rooms that never expire, profile overwrites, raw exception text).
