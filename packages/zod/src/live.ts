import { z } from "zod";
import { LeaderboardSchema } from "./play";
import { RoomStatusSchema } from "./room";
import { PlayerQuestionSchema } from "./quiz";

// Only public standings may be sent to a room. Never include answer rows or a host session.
export const LiveSnapshotSchema = z.strictObject({
  type: z.literal("room.snapshot"),
  roomId: z.uuid(),
  status: RoomStatusSchema,
  leaderboard: LeaderboardSchema,
});

export const PlayResponseSchema = z.discriminatedUnion("state", [
  z.object({
    state: z.literal("question"),
    question: PlayerQuestionSchema,
    deadlineAt: z.iso.datetime(),
    serverTime: z.iso.datetime(),
  }),
  z.object({ state: z.literal("completed"), finishedAt: z.iso.datetime() }),
]);

export type LiveSnapshot = z.infer<typeof LiveSnapshotSchema>;
export type PlayResponse = z.infer<typeof PlayResponseSchema>;
