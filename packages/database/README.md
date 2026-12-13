# Live quiz database

This package contains the PostgreSQL schema, Drizzle relations, migrations and room join helper. The frontend demo still uses browser storage.

## Local setup

Run these commands from `packages/database` after installing workspace dependencies.

```sh
bun run typecheck
bun test
bun run db:check
```

The join tests use a mock PostgreSQL client and do not connect to a database. To install the tables and leaderboard view, set `DATABASE_URL` to the intended PostgreSQL database, review the generated SQL in `drizzle/`, then run `bun run db:migrate`. After changing the schema, use `bun run db:generate --name descriptive_name` and review the new migration.

## Data model

| Table or view         | Purpose                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------- |
| `quizzes`             | Reusable quiz title and host UUID. Pass the same server-side host ID for subsequent quizzes by the same host. |
| `quiz_questions`      | Positions 1–30, four ordered choices, a diagram key and a zero-based correct index.                           |
| `quiz_rooms`          | One live run, with a room UUID, four-character code, timer, player limit and lifecycle.                       |
| `room_participants`   | One guest per join, identified by a server-generated UUID. A display name is optional.                        |
| `participant_answers` | A player's question, deadline and submission or timeout.                                                      |
| `quiz_leaderboard`    | A view that computes per-room scores and ranks, including players with zero answers. Ties share a rank.       |

## QR joins

Encode a link containing the room UUID in the QR. A short code can be reused after a room closes. An old QR will still point to the original room.

```ts
import { joinRoom } from "database";

// After validating the QR room UUID in the server route
const result = await joinRoom({ roomId }, session.participantId);
if (result.ok) {
  session.participantId = result.participant.id;
}
```

For manual entry, call `joinRoom({ code }, session.participantId)`. Omit the second argument for a new player. Only read a previous participant ID from a verified server session. A public participant ID from the leaderboard does not establish ownership. Both entry methods accept an optional `displayName`.

The helper locks the room row during admission. It allows waiting and live rooms, resumes a known participant before checking capacity, and returns `room_unavailable` or `room_full` on refusal. Use the same helper for all join paths. Drizzle generates new participant and host IDs in the application process. Direct SQL inserts must supply these IDs.

## Playing and scoring

- Validate that the quiz has at least one question and that the choices are distinct before opening a room. Keep hosted quiz content unchanged. Copy it to a new quiz to edit the answer key without affecting historical scores.
- Create rooms in `waiting`. Set `startedAt` when switching to `live`, and `endedAt` when switching to `finished` or `cancelled`.
- When serving a question, open an answer row with a server-calculated deadline. Exclude `correctIndex` from the player payload. On reconnect, read the existing open row to keep its deadline.
- Complete only rows where `completedAt` is still null. Set `selectedIndex` to 0–3 and `completedAt` to the server time before the deadline. On timeout, leave the selection null and complete the row at or after the deadline.
- In the same transaction, open the next question for that player or set their `finishedAt` after the last one. Each player can have only one open question and one row per question.
- Filter `quizLeaderboard` by `roomId` and order by `rank`, then `participantId`. A correct answer earns 1,000 points. A wrong answer or timeout earns zero.
