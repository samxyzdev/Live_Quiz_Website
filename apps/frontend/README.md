# Live Quiz frontend

For one-command startup with PostgreSQL, use the [Docker Compose setup](../../README.md#start-with-docker-compose) from the repository root.

## Run a classroom session without Docker

Install dependencies with `bun install --frozen-lockfile` at the repository root and complete the [backend setup](../backend/README.md). Start these two commands in separate terminals from the root.

```sh
bun run --cwd apps/backend dev
```

```sh
bun run --cwd apps/frontend dev
```

1. Connect the computer and phones to a trusted network that allows devices to reach each other. Open `/create` on the smartboard using localhost or the Vite **Network** URL. Use the same browser and hostname each time to keep access to saved quizzes.
2. Edit questions or choose **Use a saved quiz**. Select **Create live room**. Click the QR code to enlarge it.
3. Students scan the QR and open the link. No name, account or password is required. The phone and smartboard show the same generated player label. Students can also open `/join` and enter the four-character code.
4. Select **Start quiz**. Players progress independently. A correct answer earns 1,000 points. A wrong answer or timeout earns zero. The server ranks equal scores together. Submitting an answer opens the next question on that phone.
5. **Finish quiz** releases final scores and the answer review. Reopening the player URL in the same browser restores the current session while its cookie remains valid. The host cookie lasts seven days from quiz creation.

## Networking

The development server proxies `/api/v1` and WebSocket upgrades to `http://127.0.0.1:3000`. Set `QUIZ_API_TARGET` in the shell before starting Vite to use a different backend. Only the frontend needs to be reachable from the phones.

Both `dev` and `dev:lan` listen on the local network. When the host opens localhost, the QR code and copied join link use the computer's private IPv4 address and the current frontend port. Restart the dev server after switching networks. If several adapters or a VPN are active, open the correct network address in the browser or set `VITE_PUBLIC_ORIGIN` to the reachable frontend origin including its port.

Use the dev server only on a trusted local network. For deployment, serve the built React Router app over HTTPS. Proxy `/api/v1/*` to the backend, preserve the Host and Origin headers, forward WebSocket upgrades and include the frontend origin in `CORS_ORIGINS`. Set `NODE_ENV=production` for secure cookies. Live updates currently use a single backend process.

## Screens

| Path                                                                 | Screen                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `/create`                                                            | Write questions, choose a saved quiz, configure a room or preview locally |
| `/board/:roomId`                                                     | Host controls, QR code, live player count and standings                   |
| `/play/:roomId`                                                      | Anonymous lobby, timed questions, final scores and review                 |
| `/join`                                                              | Join by code or open the sample room                                      |
| `/`                                                                  | Playable example or local attempt                                         |
| `/lobby`, `/quiz`, `/leaderboard`, `/waiting`, `/results`, `/review` | Local preview and demo screens                                            |

## Offline preview and checks

For a single-device preview run `bun run dev` in this folder and choose **Preview on this device** or **Try demo room 8F3K**. Those rooms use browser storage and simulated players.

Run these checks from this folder. The flow tests use the built route modules.

```sh
bun run typecheck
bun run build
node --test tests/flow.test.mjs
```
