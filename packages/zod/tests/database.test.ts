import { expectTypeOf, test } from "bun:test";
import type { joinRoom } from "database";
import type * as db from "database/schema";
import type * as api from "../index";

// Run "bun run typecheck" to check these assertions. No database connection is needed.
test("parsed rows match the Drizzle tables and leaderboard view", () => {
  expectTypeOf<api.Quiz>().toEqualTypeOf<db.Quiz>();
  expectTypeOf<api.QuizRoom>().toEqualTypeOf<db.QuizRoom>();
  expectTypeOf<api.RoomParticipant>().toEqualTypeOf<db.RoomParticipant>();
  expectTypeOf<api.ParticipantAnswer>().toEqualTypeOf<db.ParticipantAnswer>();
  expectTypeOf<api.LeaderboardEntry>().toEqualTypeOf<
    typeof db.quizLeaderboard.$inferSelect
  >();

  // PostgreSQL stores varchar[]. Zod narrows the list to exactly four choices.
  expectTypeOf<api.QuizQuestion>().toExtend<db.QuizQuestion>();
  expectTypeOf<api.QuizQuestion["choices"]>().toEqualTypeOf<db.Choices>();
});

test("parsed requests fit the database writes and join helper", () => {
  type Question = ReturnType<typeof api.CreateQuestionSchema.parse>;
  type Room = ReturnType<typeof api.CreateRoomSchema.parse>;
  type Join = ReturnType<typeof api.JoinRoomSchema.parse>;
  expectTypeOf<Question & { quizId: string; position: number }>().toExtend<
    typeof db.quizQuestions.$inferInsert
  >();
  expectTypeOf<Room>().toExtend<typeof db.quizRooms.$inferInsert>();
  expectTypeOf<Join>().toExtend<Parameters<typeof joinRoom>[0]>();
});
