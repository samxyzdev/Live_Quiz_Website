# @repo/zod

Shared Zod schemas and TypeScript types for the live quiz. Both apps import from `@repo/zod`. The browser uses Zod alone. The tests use type-only imports from `database` to check Drizzle compatibility.

## Requests

| Schema                 | Input and behavior                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CreateQuizSchema`     | A title up to 80 characters and 1–30 ordered questions. The server supplies the host ID and assigns positions starting at 1.                                    |
| `CreateQuestionSchema` | Text up to 200 characters, four distinct choices up to 100 characters each, a zero-based `correctIndex`, and an optional diagram key that defaults to `custom`. |
| `CreateRoomSchema`     | A quiz UUID, a four-character alphanumeric code, optional `secondsPerQuestion` (default 30), and optional `maxPlayers` (default 50, maximum 100).               |
| `JoinRoomSchema`       | Either a QR `roomId` UUID or a short `code`. An optional `displayName` can have up to 28 characters. A blank name becomes `undefined`.                          |
| `SubmitAnswerSchema`   | A `questionId` UUID and a numeric `selectedIndex` from 0 through 3. The server handles the timer and timeouts.                                                  |

For `POST /rooms`, use `CreateRoomRequestSchema` and its parsed type `CreateRoomRequest`. Its `code` is optional so the host can ask the server to generate one. The database insert still requires a code.

The request schemas reject extra fields. Validate again on the server. Use the parsed data for database writes. The server must check room availability, ownership, deadlines and which question is open for the player.

### Join from either app

```ts
import { JoinRoomSchema, type JoinRoomInput } from "@repo/zod";

const input: JoinRoomInput = { code: "8f3k" };
const result = JoinRoomSchema.safeParse(input);
if (result.success) {
  console.log(result.data); // { code: "8F3K" }
}
```

For a QR scan, parse `{ roomId }`. In a server handler, pass the validated data to `joinRoom(result.data, session.participantId)`. A returning participant ID must come from a verified session. The database helper assigns a new participant UUID on first join.

### Map the local editor to API requests

```ts
import { CreateQuizSchema, CreateRoomSchema } from "@repo/zod";

const quiz = CreateQuizSchema.parse({
  title: room.title,
  questions: room.questions.map(({ correct, ...question }) => ({
    ...question,
    correctIndex: correct,
  })),
});

const roomInput = CreateRoomSchema.parse({
  quizId, // ID returned after the quiz is created
  code: room.code,
  secondsPerQuestion: room.seconds,
  maxPlayers: room.capacity,
});
```

The browser demo validates its existing fields with `EditorQuestionSchema`, `QuizTitleSchema`, `RoomSettingsSchema` and `JoinRoomByCodeSchema`. Form values must be converted to numbers before validating numeric fields.

## Reading data

Use `QuizSchema`, `QuizQuestionSchema`, `QuizRoomSchema`, `RoomParticipantSchema` and `ParticipantAnswerSchema` for complete records. Timestamps accept a Date or an ISO timestamp with a timezone and return a Date. Use `LeaderboardEntrySchema` for a single row and `LeaderboardSchema` for a list.

Before returning an active question, send the output of `PlayerQuestionSchema.parse(questionRow)`. It keeps only the player-facing fields and strips `correctIndex`.

## Verification

Run `bun run typecheck` and `bun test` from this directory. Type checking verifies compatibility with Drizzle and the join helper. The tests run without a PostgreSQL connection.
