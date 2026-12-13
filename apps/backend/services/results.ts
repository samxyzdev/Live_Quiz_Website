import { LeaderboardSchema, type LiveSnapshot, type RoomStatus } from "@repo/zod";
import { and, db, eq, participantAnswers, quizLeaderboard, quizQuestions, quizRooms } from "database";
import type { Viewer } from "../types/api";
import { ApiError } from "../utilities/http";
import { accessibleRoom } from "./rooms";

function requireFinished(status: RoomStatus) {
  if (status !== "finished")
    throw new ApiError(409, "results_pending", "Wait for the host to finish the quiz.");
}

export async function standings(roomId: string, viewer: Viewer, final: boolean) {
  const room = await accessibleRoom(roomId, viewer);
  if (final) requireFinished(room.status);
  const leaderboard = await loadLeaderboard(roomId);
  return {
    status: room.status,
    leaderboard,
    me: leaderboard.find((entry) => entry.participantId === viewer.playerId) ?? null,
  };
}

export async function answerReview(roomId: string, playerId: string) {
  const room = await accessibleRoom(roomId, { playerId });
  requireFinished(room.status);
  const rows = await db
    .select({
      question: quizQuestions,
      selectedIndex: participantAnswers.selectedIndex,
      completedAt: participantAnswers.completedAt,
    })
    .from(quizQuestions)
    .leftJoin(
      participantAnswers,
      and(
        eq(participantAnswers.questionId, quizQuestions.id),
        eq(participantAnswers.participantId, playerId),
      ),
    )
    .where(eq(quizQuestions.quizId, room.quizId))
    .orderBy(quizQuestions.position);
  return rows.map(({ question, selectedIndex, completedAt }) => ({
    ...question,
    selectedIndex,
    completedAt,
    correct: selectedIndex === question.correctIndex,
  }));
}

async function loadLeaderboard(roomId: string) {
  const rows = await db
    .select()
    .from(quizLeaderboard)
    .where(eq(quizLeaderboard.roomId, roomId))
    .orderBy(quizLeaderboard.rank, quizLeaderboard.participantId);
  return LeaderboardSchema.parse(rows);
}

export async function roomSnapshot(roomId: string): Promise<LiveSnapshot> {
  // Read standings after status so a final snapshot always includes the last accepted answers.
  const [room] = await db
    .select({ status: quizRooms.status })
    .from(quizRooms)
    .where(eq(quizRooms.id, roomId));
  if (!room) throw new Error("Room not found");
  return { type: "room.snapshot", roomId, status: room.status, leaderboard: await loadLeaderboard(roomId) };
}
