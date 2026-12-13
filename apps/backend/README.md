# Live quiz HTTP API

The API uses Express 5 on Bun with PostgreSQL and Drizzle. The `cors` middleware allows credentialed requests from the configured frontend origins. Express signs HTTP-only cookies and `cookie-parser` verifies them on incoming requests. All quiz request schemas and domain types come from `@repo/zod` in `packages/zod`.

## Request handling

The Express app is configured directly in `index.ts`. Middleware checks origins, parses JSON up to 128 KB and verifies signed cookies. Running the entry file starts a single HTTP listener and attaches the WebSocket room manager to it. Tests import the same app without opening a port. The routers in `routes/` dispatch to Express controllers. Controllers validate requests and pass parsed inputs to database services. Express forwards errors from async controllers to `middleware/error.ts`.

## Local setup

1. Run `bun install --frozen-lockfile` at the workspace root if dependencies are missing.
2. Set `DATABASE_URL` in `packages/database/.env` or the backend environment. For a new development database, review the migrations and run `bun run db:migrate` from `packages/database`.
3. Copy `.env.example` to `.env` in the backend. Put the output of `openssl rand -hex 32` in `COOKIE_SECRET` to keep sessions valid across restarts.
4. Run `bun run dev`. Set `SERVER_PORT` to override the default port of 3000. The default URL is `http://localhost:3000/api/v1`. Use `bun start` for a single process without watch mode.

`GET /health` checks the HTTP handler only. The server needs a database URL at startup. Set `CORS_ORIGINS` to a comma-separated list of exact frontend origins and send browser requests with `credentials: "include"`. Use the same hostname for both apps locally. In production use HTTPS on the same site, set `NODE_ENV=production`, and keep a stable `COOKIE_SECRET` of at least 32 random characters across all instances. A cookie secret is required in every environment.

For classroom use, start the frontend with `bun run dev` from `apps/frontend` and open `/create`. The Vite proxy forwards HTTP and WebSocket traffic to this server. There is no additional WebSocket process.

## Endpoints

Every path below is relative to `/api/v1`. Send JSON for endpoints that take a request body. Success responses contain `{ success: true, data }`. Errors contain `{ success: false, code, message, issues? }`.

| Method | Path                         | Caller and behavior                                                                                                     |
| ------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| GET    | `/health`                    | Check that the API is running.                                                                                          |
| POST   | `/quizzes`                   | Create a quiz and its ordered questions together. The first quiz creates a host cookie.                                 |
| GET    | `/quizzes`                   | List this host's quizzes.                                                                                               |
| GET    | `/quizzes/:quizId`           | Get a host-owned quiz including its answer key.                                                                         |
| POST   | `/rooms`                     | Host a saved quiz. Pass `quizId` and optionally `code`, `maxPlayers` (50), `secondsPerQuestion` (30).                   |
| POST   | `/rooms/join`                | Join with either `roomId` or `code` plus an optional `displayName`. A new join returns 201. A resumed join returns 200. |
| GET    | `/rooms/:roomId`             | Get the lobby, room status, players and question count as a host or member.                                             |
| POST   | `/rooms/:roomId/start`       | Host changes a waiting room to live.                                                                                    |
| POST   | `/rooms/:roomId/play`        | Player opens their first question, resumes it, or advances past an expired deadline.                                    |
| POST   | `/rooms/:roomId/answers`     | Player submits `{ questionId, selectedIndex }` and gets the next question or a completed state.                         |
| GET    | `/rooms/:roomId/leaderboard` | Host or member gets the current ranking and their own entry if playing.                                                 |
| WS     | `/rooms/:roomId/live`        | Host or joined player receives the room status and ranked scores after changes.                                         |
| POST   | `/rooms/:roomId/finish`      | Host ends a live room and releases results.                                                                             |
| POST   | `/rooms/:roomId/cancel`      | Host cancels a waiting or live room. Cancelled rooms cannot release results.                                            |
| GET    | `/rooms/:roomId/results`     | Get the final leaderboard and personal result once finished.                                                            |
| GET    | `/rooms/:roomId/review`      | Player gets their selections and the correct answers once finished.                                                     |

The server reads signed cookies from `req.signedCookies`. Cookies issued by the earlier custom signing format will need a fresh session. A host can create multiple rooms for a quiz. Share the room UUID in the QR link. A short code can be reused when a room closes. The server creates a participant UUID for each new join. Signed HTTP-only cookies last seven days and are scoped by role and room. A host who also wants to play can join separately. A participant ID from a lobby or leaderboard cannot authenticate a request. Losing the cookie loses access to that guest or host identity.

## Example flow

The following calls use two independent cookie jars. Run them from the same directory and substitute the IDs returned by the API.

```sh
api=http://localhost:3000/api/v1
curl -c host.cookies -b host.cookies --json '{
  "title":"Quick maths",
  "questions":[
    {"text":"2 + 2?","choices":["1","2","3","4"],"correctIndex":3},
    {"text":"3 + 3?","choices":["6","7","8","9"],"correctIndex":0}
  ]
}' "$api/quizzes"

quizId='<quiz id>'
curl -b host.cookies --json "{\"quizId\":\"$quizId\",\"code\":\"8F3K\"}" "$api/rooms"

roomId='<room id>'
curl -c player.cookies -b player.cookies --json "{\"roomId\":\"$roomId\"}" "$api/rooms/join"
curl -b host.cookies -X POST "$api/rooms/$roomId/start"
curl -b player.cookies -X POST "$api/rooms/$roomId/play"

questionId='<first question id>'
curl -b player.cookies --json "{\"questionId\":\"$questionId\",\"selectedIndex\":3}" "$api/rooms/$roomId/answers"
questionId='<second question id from the previous response>'
curl -b player.cookies --json "{\"questionId\":\"$questionId\",\"selectedIndex\":0}" "$api/rooms/$roomId/answers"

curl -b host.cookies -X POST "$api/rooms/$roomId/finish"
curl -b player.cookies "$api/rooms/$roomId/results"
curl -b player.cookies "$api/rooms/$roomId/review"
```

Keep cookie jars private and delete them after testing.

## Player behavior

- Connect to `/api/v1/rooms/:roomId/live` with the signed cookie after joining. Wait for a `room.snapshot` with status `live`. Call `POST /play` on initial entry, on reconnect and when the timer reaches zero. Reopening a question keeps its original deadline. There is no background task that starts unseen questions.
- Render `data.question` immediately whenever `data.state` is `"question"`. Use `deadlineAt` and `serverTime` to calculate the remaining time. The active payload excludes the correct answer.
- Send a numeric choice index from 0 through 3. The server checks the player's open question under a row lock. A late submission records a timeout and ignores the selection. Each correct answer earns 1,000 points. Ties share a rank.
- On a duplicate submission, `409 stale_question` means the player should call `POST /play` to resume. On `state: "completed"` wait for the host to finish. Results and review return `409 results_pending` while live. The host can end a room early. Unanswered questions earn zero points.
- Live phones use `/play/:roomId`. The host controls the room from `/board/:roomId`. The offline preview and sample room remain local.

## Tests

Run `bun run typecheck` and `bun test` without a running database. For the two-player integration test, set `TEST_DATABASE_URL` to a dedicated PostgreSQL test database and run `bun run test:postgres`. The test creates a uniquely named schema, applies the migrations, exercises the Express routes in-process, tests signed WebSocket connections on a temporary loopback port and removes the test schema afterward. The database role needs permission to create a schema. The test never falls back to `DATABASE_URL`.
