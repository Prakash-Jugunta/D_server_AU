# Multiplayer UNO

Live UNO rooms for The Lobby. The server owns the deck, hands, and turn order. Each browser only receives its own cards plus public table state.

## Rules implemented

Official Mattel UNO, 2–10 players, 108-card deck:

- Per color: one 0, two each of 1–9, two Skip, two Reverse, two Draw Two
- Four Wild and four Wild Draw Four
- Shuffle on the server, deal 7 cards each, flip a starter
- Wild Draw Four as the starter is returned to the deck and another card is flipped
- Starting Draw Two: first player draws 2 and is skipped
- Starting Reverse: dealer goes first and play changes direction
- Starting Skip: first player is skipped
- Starting Wild: first player chooses the color
- Match by color, number, or symbol; Wild may be played at any time
- Wild Draw Four may be challenged. If the player still held a card of the previous color, they draw 4. If the play was legal, the challenger draws 6
- Draw when you cannot or choose not to play; you may play the drawn card if it is legal
- When the draw pile is empty, the discard pile (except the top card) is shuffled back in
- Call UNO at one card. Another player may catch a missed call before the next player acts; the penalty is 2 cards
- Two-player Reverse and Skip let the same player go again
- If the last card is a Draw Two or Wild Draw Four, the next player still draws those cards before scoring
- Round score: numbers = face value, Skip/Reverse/Draw Two = 20, Wilds = 50
- Results go to `leaderboard_entries` with `game_key = uno`

House rules **7-0** and **jump-in** stay off. **Stacking** Draw Two / Draw Four is a host toggle and is off by default.

A 25-second turn timer auto-draws and then skips idle players. Disconnects have an 8-second reconnect grace. Leaving mid-game shuffles that hand into the draw pile; the round continues if two or more players remain. Empty rooms expire after 30 seconds.

## Protocol

`GET /api/uno/session` returns `{ token, wsUrl, discordId }`. Open `wsUrl?token=...` on `/ws/uno`.

Client → server: `create`, `join`, `quick_join`, `list`, `ready`, `settings`, `start`, `play` (`cardId`, optional `color`), `color`, `draw`, `pass`, `uno`, `catch` (`targetId`), `accept_wd4`, `challenge_wd4`, `rematch`, `leave`, `ping`.

Server → client: `hello`, `rooms`, `room`, `state`, `results`, `error`, `room_closed`, `pong`.

`state.hand` is only the receiving player's cards. Other seats expose `cardCount`, never card faces.

## Persistence

Flyway **V4** (`V4__multiplayer_uno.sql`) adds `uno_matches` and `uno_match_players`. Snake already uses V3, so UNO uses the next version.

## Local test

```bash
cd backend
SPRING_PROFILES_ACTIVE=dev bash ./mvnw spring-boot:run
```

```bash
cd frontend
npm run dev
```

Open separate browser contexts:

- `http://localhost:5173/dashboard?devRole=admin`
- `http://localhost:5173/dashboard?devRole=member`
- `http://localhost:5173/dashboard?devRole=tree`

`vii` also works. Open **Game**, choose **UNO**, create a private room, join with the code, and let the host start. Vite proxies `/api` and `/ws` to port 8080.
