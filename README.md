# Live Quiz

## Start with Docker Compose

Start Docker Desktop, then run this command from the repository root.

```sh
docker compose up -d --build
```

Open [Create a quiz](http://localhost:5173/create). The default quiz contains 30 Python for Pharmacy questions. Select **Create live room** to show the QR code on the smartboard.

- Compose generates the database password and cookie signing key on first use. The `init` service exits successfully after preparing them.
- The `db` service runs PostgreSQL 17 on the internal network. The `app` service waits for PostgreSQL and applies pending Drizzle migrations before listening.
- Express serves the compiled React Router app, API and WebSocket on one port. No local Bun, Node or PostgreSQL process is required.
- Docker uses its own database and host cookie. Existing quizzes from a separate development database stay there. Normal stops and restarts preserve the Docker database and signing key in named volumes.

### Joining from phones

Keep the computer and phones on the same trusted network. The classroom setup uses HTTP. On the host, open the computer's LAN address followed by `:5173/create` in a browser, for example `http://192.168.1.25:5173/create`. The QR code uses that address. Use the same browser and hostname to access saved quizzes.

To open the board on localhost and generate QR links for phones, set `QUIZ_LAN_IP` in the root `.env` to the computer's current Wi-Fi or Ethernet IPv4 address. Update it if the address changes and run `docker compose up -d`. Docker bridge addresses are internal to Docker.

If port 5173 is busy, stop the local frontend or set `QUIZ_PORT=8080` in the root `.env` and run `docker compose up -d`. The QR code retains the browser's port.

### Common commands

| Task | Command |
| --- | --- |
| Start again | `docker compose up -d` |
| Rebuild after code changes | `docker compose up -d --build` |
| Check readiness | `docker compose ps` |
| Watch startup or migration logs | `docker compose logs -f app db` |
| Stop and keep data | `docker compose down` |

Avoid `docker compose down -v` unless you intend to erase the database and signing keys.

For development without Docker, see the [frontend](apps/frontend/README.md) and [backend](apps/backend/README.md) setup guides.

---

# Turborepo starter

This Turborepo starter is maintained by the Turborepo core team.

## Using this example

Run the following command:

```sh
npx create-turbo@latest
```

## What's inside?

This Turborepo includes the following packages/apps:

### Apps and Packages

- `docs`: a [Next.js](https://nextjs.org/) app
- `web`: another [Next.js](https://nextjs.org/) app
- `@repo/ui`: a stub React component library shared by both `web` and `docs` applications
- `@repo/eslint-config`: `eslint` configurations (includes `@next/eslint-plugin-next` and `eslint-config-prettier`)
- `@repo/typescript-config`: `tsconfig.json`s used throughout the monorepo

Each package/app is 100% [TypeScript](https://www.typescriptlang.org/).

### Utilities

This Turborepo has some additional tools already setup for you:

- [TypeScript](https://www.typescriptlang.org/) for static type checking
- [ESLint](https://eslint.org/) for code linting
- [Prettier](https://prettier.io) for code formatting

### Build

To build all apps and packages, run the following command:

With [global `turbo`](https://turborepo.dev/docs/getting-started/installation#global-installation) installed (recommended):

```sh
cd my-turborepo
turbo build
```

Without global `turbo`, use your package manager:

```sh
cd my-turborepo
npx turbo build
bun exec turbo build
bun exec turbo build
```

You can build a specific package by using a [filter](https://turborepo.dev/docs/crafting-your-repository/running-tasks#using-filters):

With [global `turbo`](https://turborepo.dev/docs/getting-started/installation#global-installation) installed:

```sh
turbo build --filter=docs
```

Without global `turbo`:

```sh
npx turbo build --filter=docs
bun exec turbo build --filter=docs
bun exec turbo build --filter=docs
```

### Develop

To develop all apps and packages, run the following command:

With [global `turbo`](https://turborepo.dev/docs/getting-started/installation#global-installation) installed (recommended):

```sh
cd my-turborepo
turbo dev
```

Without global `turbo`, use your package manager:

```sh
cd my-turborepo
npx turbo dev
bun exec turbo dev
bun exec turbo dev
```

You can develop a specific package by using a [filter](https://turborepo.dev/docs/crafting-your-repository/running-tasks#using-filters):

With [global `turbo`](https://turborepo.dev/docs/getting-started/installation#global-installation) installed:

```sh
turbo dev --filter=web
```

Without global `turbo`:

```sh
npx turbo dev --filter=web
bun exec turbo dev --filter=web
bun exec turbo dev --filter=web
```

### Remote Caching

> [!TIP]
> Vercel Remote Cache is free for all plans. Get started today at [vercel.com](https://vercel.com/signup?utm_source=remote-cache-sdk&utm_campaign=free_remote_cache).

Turborepo can use a technique known as [Remote Caching](https://turborepo.dev/docs/core-concepts/remote-caching) to share cache artifacts across machines, enabling you to share build caches with your team and CI/CD pipelines.

By default, Turborepo will cache locally. To enable Remote Caching you will need an account with Vercel. If you don't have an account you can [create one](https://vercel.com/signup?utm_source=turborepo-examples), then enter the following commands:

With [global `turbo`](https://turborepo.dev/docs/getting-started/installation#global-installation) installed (recommended):

```sh
cd my-turborepo
turbo login
```

Without global `turbo`, use your package manager:

```sh
cd my-turborepo
npx turbo login
bun exec turbo login
bun exec turbo login
```

This will authenticate the Turborepo CLI with your [Vercel account](https://vercel.com/docs/concepts/personal-accounts/overview).

Next, you can link your Turborepo to your Remote Cache by running the following command from the root of your Turborepo:

With [global `turbo`](https://turborepo.dev/docs/getting-started/installation#global-installation) installed:

```sh
turbo link
```

Without global `turbo`:

```sh
npx turbo link
bun exec turbo link
bun exec turbo link
```

## Useful Links

Learn more about the power of Turborepo:

- [Tasks](https://turborepo.dev/docs/crafting-your-repository/running-tasks)
- [Caching](https://turborepo.dev/docs/crafting-your-repository/caching)
- [Remote Caching](https://turborepo.dev/docs/core-concepts/remote-caching)
- [Filtering](https://turborepo.dev/docs/crafting-your-repository/running-tasks#using-filters)
- [Configuration Options](https://turborepo.dev/docs/reference/configuration)
- [CLI Usage](https://turborepo.dev/docs/reference/command-line-reference)
# Live_Quiz_Website
