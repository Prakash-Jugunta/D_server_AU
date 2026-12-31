# The Lobby

Community dashboard for the **Anything but Among Us** Discord server.

- Frontend: React + Vite on Vercel (`https://d-server-au.vercel.app`)
- Backend: Spring Boot on Render (`https://the-lobby-backend-sg.onrender.com`)
- Auth: existing Discord OAuth2 login. Only members of the configured guild can sign in.

This upgrade adds a redesigned member dashboard, PostgreSQL persistence, live Connect Four, movie and game recommendations, and an admin portal.

## Why PostgreSQL

The backend is already Spring Boot. The original `pom.xml` even had JPA and PostgreSQL commented in. Render provides managed Postgres, the data is relational (users, likes, leaderboard rows, recommendations), and Flyway can version the schema. MongoDB would have meant a second persistence style next to Spring MVC without a real benefit for this app.

## Local setup

### Backend

Java 21 is required.

```bash
cd backend
# Use the committed dev profile for in-memory H2, seed data, and /api/dev/login
SPRING_PROFILES_ACTIVE=dev bash ./mvnw spring-boot:run
```

Without the local profile, set the Discord and database variables listed below.

The `dev` profile:

- uses in-memory H2 in PostgreSQL mode
- seeds sample users, movies, and game recommendations
- enables `POST /api/dev/login` for local screenshots
- **must never be enabled on Render**

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api`, `/oauth2`, `/login`, and `/ws` to `http://localhost:8080`.

Open `http://localhost:5173`.

### Multiplayer Snake locally

1. Start the backend with the `dev` profile and the frontend as above.
2. Sign in. With `dev`, open `http://localhost:5173/dashboard?devRole=admin` in one window and `http://localhost:5173/dashboard?devRole=member` in another. `tree` and `vii` also work. `POST /api/dev/login` accepts the same roles.
3. Open the dashboard **Game** tab, choose **Multiplayer**, and create a room.
4. In the second window, join with the 6-character code or Quick join.
5. The host starts the match. Arrow keys / WASD or the on-screen pad steer. Late joiners spectate until the next round.

The browser talks to `/ws/snake` on the backend. Vite already proxies `/ws` to `localhost:8080`. Production still needs `REALTIME_PUBLIC_URL` so the page can open `wss://…/ws/snake` on Render; Vercel cannot host the socket.

Two windows are enough to start a match. A third window as `tree` or `vii` is useful for a 3-player round.

### Multiplayer UNO locally

The same backend and frontend processes host UNO. Open **Game**, choose **UNO**, and use the same `devRole` windows. Details are in `docs/multiplayer-uno.md`. The socket is `/ws/uno`. Flyway V4 stores UNO matches; leaderboard rows use `game_key = uno`.

## Environment variables

### Render (backend)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DISCORD_BOT_TOKEN` | no while the bot is disabled | Existing bot token. Needed again only after `DISCORD_BOT_ENABLED=true` |
| `DISCORD_GUILD_ID` | yes | Existing guild ID. Login still requires membership in this server |
| `DISCORD_BOT_ENABLED` | no | Defaults to `false`. Leave it off until Discord's bot rate limit clears |
| `DISCORD_CLIENT_ID` | yes | Existing Discord OAuth client ID |
| `DISCORD_CLIENT_SECRET` | yes | Existing Discord OAuth client secret |
| `DISCORD_REDIRECT_URI` | yes | Existing OAuth callback, typically `https://d-server-au.vercel.app/login/oauth2/code/discord` |
| `DATABASE_URL` | yes for new features | Render Postgres URL (`postgres://...` or `jdbc:postgresql://...`). If this is missing, the site still boots; Discord login and server stats keep working, and community APIs return HTTP 503 with a clear message |
| `ADMIN_DISCORD_IDS` | no | Extra Discord admin IDs, separated by commas. The two lobby admins are configured separately in `app.lobby-admin-ids`. |
| `REALTIME_PUBLIC_URL` | yes for production multiplayer | Public WebSocket origin for the same backend as the Vercel API rewrites, e.g. `wss://the-lobby-backend-sg.onrender.com` |
| `REALTIME_TOKEN_SECRET` | optional | HMAC secret for short-lived game tokens. Defaults to the Discord client secret |
| `APP_DEV_LOGIN` | no | Leave unset or `false` in production |
| `FRONTEND_URL` | recommended | Frontend origin for OAuth redirects, CORS, and WebSockets. Defaults to `https://d-server-au.vercel.app` |
| `ID_LOGIN_ENABLED` | no | Temporary ID login. Defaults to `false`. Unset it to turn the feature off |
| `ID_LOGIN_ALLOWED_IDS` | yes if ID login is on | Comma-separated Discord user IDs allowed to use ID login. Spaces are trimmed. If empty, `ADMIN_DISCORD_IDS` is used |

Spring also accepts `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` if you prefer JDBC values over `DATABASE_URL`.

### Vercel (frontend)

The frontend keeps using relative `/api` calls. Vercel already rewrites those to Render.

| Variable | Required | Purpose |
| --- | --- | --- |
| none required | | Existing Vercel project settings can stay as they are |

Optional: if you later add a `VITE_` variable, rebuild the frontend after setting it. When the backend does not advertise `REALTIME_PUBLIC_URL`, the production WebSocket fallbacks are `wss://the-lobby-backend-sg.onrender.com/ws/connect-four` and `wss://the-lobby-backend-sg.onrender.com/ws/snake`.

## Deploy notes

1. Create a Render PostgreSQL instance and copy its **Internal Database URL** into the backend service as `DATABASE_URL`.
2. Set `REALTIME_PUBLIC_URL=wss://the-lobby-backend-sg.onrender.com` on Render.
3. Optionally set `ADMIN_DISCORD_IDS` to grant additional Discord accounts admin access.
4. Leave `DISCORD_BOT_ENABLED` unset or `false`. The backend will start without connecting to Discord.
5. Keep the existing Discord redirect URL. No new Discord OAuth scopes are required (`identify` and `guilds` are enough).
6. Optionally set `FRONTEND_URL=https://d-server-au.vercel.app` on Render. Failed Discord logins now redirect to that site's `/access-denied` page instead of localhost.
7. Do **not** set `SPRING_PROFILES_ACTIVE=dev`, `SPRING_PROFILES_ACTIVE=local`, or `APP_DEV_LOGIN=true` on Render.
8. Merge only after the database exists if you want movies, game recs, and the leaderboard to work immediately. Merging before that will not take the current site down.
9. Render will run Flyway on startup and create the schema automatically.
10. Vercel and Render both continue to auto-deploy from `main`. Existing build and start commands stay the same:
   - Frontend: `npm run build` in `frontend`
   - Backend: the existing Dockerfile (`java -Dserver.port=${PORT:-8080} -jar app.jar`)
11. The backend Docker build resolves Maven dependencies through Google's Maven Central mirror and retries HTTP 429 responses. The runtime image and start command are unchanged.

## Multiplayer sessions

Production uses Spring Session JDBC when the database is configured. Flyway V4 creates the session tables. Users with an old in-memory session must sign in once after the upgrade. Active sessions then survive backend restarts until they expire or the user logs out. The dev, local and test profiles keep servlet sessions in memory.

Keep the Discord callback and API requests on the same frontend host so the browser sends the session cookie. Live games still use in-memory rooms. Use one backend instance for both the API and WebSocket endpoints. A restart ends active games.

## Discord bot temporarily disabled

Discord rate-limited the bot, and the old JDA startup waited on that connection before opening a port. Bot features are off by default:

- The backend starts without connecting to Discord.
- `/api/server/overview` and `/api/analytics/overview` return `available: false` and `Stats temporarily unavailable.`
- The public homepage shows that friendly paused state instead of an error.
- Discord OAuth login is unchanged and still uses the existing client ID/secret.

To re-enable later, after Discord's rate limit clears:

1. Set `DISCORD_BOT_ENABLED=true` on Render.
2. Confirm `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID` are still set.
3. Redeploy the backend.

## Temporary ID login

Discord OAuth is currently unreliable in production because Discord/Cloudflare rate-limits Render's IP. `ID_LOGIN_ENABLED=true` turns on a temporary fallback: `POST /api/auth/id-login` with `{ "discordId": "..." }`.

This is temporary and insecure by design. Discord user IDs are public, so anyone who knows an allow-listed ID could sign in as that person. That is why the endpoint only accepts IDs from `ID_LOGIN_ALLOWED_IDS`, or from `ADMIN_DISCORD_IDS` if that list is empty. CSRF is still required, and the endpoint is rate-limited.

To turn it off, unset `ID_LOGIN_ENABLED` or set it to `false`, then redeploy the backend.

## Admin access

Sign in through Discord and select **Admin** or open `/dashboard/admin`. The backend checks the authenticated account on every `/api/admin/**` route. Temporary ID-only sessions cannot use the admin portal.

The default lobby admins are `1165706196729221301` and `863071631961620500`. Change `app.lobby-admin-ids` in `application.properties` or override it with `APP_LOBBYADMINIDS` to replace this list. The backend also accepts additional IDs from `ADMIN_DISCORD_IDS`. Restart the backend after changes.

Hiding the Admin link in the UI is not the security boundary.

## Tests

```bash
cd backend
bash ./mvnw test
```

The smoke tests cover health, auth, movie posting and likes, game recommendation validation, admin authorization, and room management. Snake engine, room lifecycle, and a three-client WebSocket match are covered under `backend/src/test/java/com/discordwebsite/backend/snake`. UNO deck, rules, and a three-client WebSocket match are covered under `backend/src/test/java/com/discordwebsite/backend/uno`.

## New routes

- `/dashboard` member home, including the original greeting cards and Snake (single player and multiplayer)
- `/dashboard/movies`
- `/dashboard/games`
- `/dashboard/play` and `/dashboard/play/:code`
- `/dashboard/leaderboard`
- `/dashboard/admin`
