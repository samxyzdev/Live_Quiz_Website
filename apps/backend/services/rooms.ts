import { randomInt } from "node:crypto";
import type { CreateRoomRequest, JoinRoomInput, RoomStatus } from "@repo/zod";
import {
  and,
  db,
  eq,
  inArray,
  isNull,
  joinRoom,
  lte,
  participantAnswers,
  quizQuestions,
  quizRooms,
  quizzes,
  roomParticipants,
  sql,
} from "database";
import type { Viewer } from "../types/api";
import { ApiError } from "../utilities/http";
import { ownedQuiz } from "./quizzes";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newCode() {
  return Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export async function createRoom(hostId: string, input: CreateRoomRequest) {
  await ownedQuiz(hostId, input.quizId);
  const count = await db.$count(quizQuestions, eq(quizQuestions.quizId, input.quizId));
  if (!count) throw new ApiError(409, "empty_quiz", "Add a question before opening a room.");

  // The unique index decides which concurrent host wins a code.
  for (let attempt = 0; attempt < 5; attempt++) {
    const [room] = await db
      .insert(quizRooms)
      .values({ ...input, code: input.code ?? newCode() })
      .onConflictDoNothing()
      .returning();
    if (room) return room;
    if (input.code) throw new ApiError(409, "code_taken", "That room code is already in use.");
  }
  throw new ApiError(503, "code_unavailable", "Please try creating the room again.");
}

function unavailable() {
  return new ApiError(404, "room_unavailable", "Room not found or closed.");
}

async function resolveRoomId(input: JoinRoomInput) {
  if ("roomId" in input) return input.roomId.toLowerCase();
  const [match] = await db
    .select({ id: quizRooms.id })
    .from(quizRooms)
    .where(and(eq(quizRooms.code, input.code), inArray(quizRooms.status, ["waiting", "live"])));
  if (!match) throw unavailable();
  return match.id;
}

export async function joinQuizRoom(input: JoinRoomInput, previousId: (roomId: string) => string | undefined) {
  // Short codes can be reused. Bind the cookie to the resolved room UUID and
  // let the database helper recheck admission and capacity under its row lock.
  const roomId = await resolveRoomId(input);
  const result = await joinRoom({ roomId, displayName: input.displayName }, previousId(roomId));
  if (!result.ok) {
    if (result.reason === "room_full") throw new ApiError(409, "room_full", "This room is full.");
    throw unavailable();
  }
  return result;
}

export async function accessibleRoom(roomId: string, viewer: Viewer) {
  if (!viewer.hostId && !viewer.playerId)
    throw new ApiError(401, "session_required", "Join this room first.");
  const [row] = await db
    .select({ room: quizRooms, title: quizzes.title, hostId: quizzes.hostId })
    .from(quizRooms)
    .innerJoin(quizzes, eq(quizzes.id, quizRooms.quizId))
    .where(eq(quizRooms.id, roomId));
  if (!row) throw unavailable();
  const isHost = row.hostId === viewer.hostId;
  if (!isHost) {
    const denied = new ApiError(403, "access_denied", "Join this room first.");
    if (!viewer.playerId) throw denied;
    const [member] = await db
      .select({ id: roomParticipants.id })
      .from(roomParticipants)
      .where(and(eq(roomParticipants.roomId, roomId), eq(roomParticipants.id, viewer.playerId)));
    if (!member) throw denied;
  }
  return { ...row.room, title: row.title, isHost };
}

export async function lobby(roomId: string, viewer: Viewer) {
  const room = await accessibleRoom(roomId, viewer);
  const [questionCount, players] = await Promise.all([
    db.$count(quizQuestions, eq(quizQuestions.quizId, room.quizId)),
    db
      .select({
        id: roomParticipants.id,
        displayName: roomParticipants.displayName,
        finishedAt: roomParticipants.finishedAt,
      })
      .from(roomParticipants)
      .where(eq(roomParticipants.roomId, roomId))
      .orderBy(roomParticipants.joinedAt),
  ]);
  return { ...room, questionCount, playerCount: players.length, players };
}

const allowed: Record<RoomStatus, readonly RoomAction[]> = {
  waiting: ["start", "cancel"],
  live: ["finish", "cancel"],
  cancelled: [],
  finished: [],
};
export type RoomAction = "start" | "finish" | "cancel";

export async function changeRoom(hostId: string, roomId: string, action: RoomAction) {
  return db.transaction(async (tx) => {
    const [room] = await tx
      .select({ status: quizRooms.status, hostId: quizzes.hostId })
      .from(quizRooms)
      .innerJoin(quizzes, eq(quizzes.id, quizRooms.quizId))
      .where(eq(quizRooms.id, roomId))
      .for("update", { of: quizRooms });
    if (!room) throw unavailable();
    if (room.hostId !== hostId) throw new ApiError(403, "host_required", "Only the room host can do that.");
    if (!allowed[room.status].includes(action)) {
      throw new ApiError(409, "invalid_transition", "Cannot " + action + " a " + room.status + " room.");
    }

    const now = sql`clock_timestamp()`;
    const [updated] = await tx
      .update(quizRooms)
      .set(
        action === "start"
          ? { status: "live", startedAt: now }
          : { status: action === "finish" ? "finished" : "cancelled", endedAt: now },
      )
      .where(eq(quizRooms.id, roomId))
      .returning();

    if (action === "finish") {
      // Record expired attempts from disconnected players, keeping early stops unanswered.
      const players = tx
        .select({ id: roomParticipants.id })
        .from(roomParticipants)
        .where(eq(roomParticipants.roomId, roomId));
      await tx
        .update(participantAnswers)
        .set({ completedAt: participantAnswers.deadlineAt })
        .where(
          and(
            inArray(participantAnswers.participantId, players),
            isNull(participantAnswers.completedAt),
            lte(participantAnswers.deadlineAt, now),
          ),
        );
    }
    return updated;
  });
}
