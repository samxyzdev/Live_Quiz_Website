# Live room updates

`RoomHub.getInstance()` returns the same `roomHub` across the backend in one process. Start `apps/backend` normally. Its HTTP server also handles WebSocket upgrades through `attachLiveRooms(server)`. There is no extra port to configure.

## Room protocol

1. The host creates a room. A phone opens the QR link at `/play/:roomId`, which posts the room ID to `/api/v1/rooms/join`. The server assigns an anonymous ID and signs a room cookie.
2. Both browsers connect to `/api/v1/rooms/:roomId/live` over `ws` or `wss`. The backend checks the request origin, verifies the signed cookie and checks room ownership or membership before accepting the upgrade.
3. Each connection receives the current `room.snapshot` defined in `packages/zod/src/live.ts`. A snapshot includes the room ID, status and leaderboard. Answer keys and cookies stay out of the message.
4. Players submit answers over HTTP. Controllers call `roomHub.refresh(roomId)` after database changes commit. The hub coalesces concurrent refreshes, reloads the rankings from PostgreSQL and broadcasts to that room. Browser messages on the WebSocket close the read-only connection.
5. The hub checks for disconnected sockets every 25 seconds and removes empty rooms. A reconnect receives a fresh snapshot. A page reload resumes through the signed session cookie.

For deployment, forward HTTP and WebSocket upgrades for `/api/v1/*` to the same backend. Use one backend process for live rooms. Multiple independent workers need a shared subscription mechanism to propagate room changes.

## Checks

Run `bun run typecheck` and `bun test` here. Run `bun run test:postgres` from `apps/backend` with a dedicated `TEST_DATABASE_URL` to exercise real sessions and score updates.
