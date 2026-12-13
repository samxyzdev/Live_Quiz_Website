import { and, eq, inArray } from "drizzle-orm";
import { db } from "./client";
import { quizRooms, roomParticipants, type RoomParticipant } from "./db/schema";

type RoomLookup = { roomId: string } | { code: string };
type JoinResult = { ok: true; participant: RoomParticipant; resumed: boolean } | { ok: false; reason: "room_unavailable" | "room_full" };

// Only pass a previous ID from a verified server session, never from the QR
// or the request body. New IDs are assigned by roomParticipants.id.
export async function joinRoom(lookup: RoomLookup & { displayName?: string }, previousParticipantId?: string): Promise<JoinResult> {
  const match = "roomId" in lookup ? eq(quizRooms.id, lookup.roomId) : eq(quizRooms.code, lookup.code.trim().toUpperCase());

  return db.transaction(async (tx) => {
    // Serialize joins on this room so simultaneous scans cannot claim the last seat twice.
    const [room] = await tx
      .select()
      .from(quizRooms)
      .where(and(match, inArray(quizRooms.status, ["waiting", "live"])))
      .for("update");
    if (!room) return { ok: false, reason: "room_unavailable" };

    const inRoom = eq(roomParticipants.roomId, room.id);
    if (previousParticipantId) {
      const [existing] = await tx
        .select()
        .from(roomParticipants)
        .where(and(inRoom, eq(roomParticipants.id, previousParticipantId)));
      if (existing) return { ok: true, participant: existing, resumed: true };
    }

    const players = await tx.$count(roomParticipants, inRoom);
    if (players >= room.maxPlayers) return { ok: false, reason: "room_full" };

    const [participant] = await tx
      .insert(roomParticipants)
      .values({
        roomId: room.id,
        quizId: room.quizId,
        displayName: lookup.displayName?.trim() || null,
      })
      .returning();
    if (!participant) throw new Error("The join did not create a participant.");
    return { ok: true, participant, resumed: false };
  });
}
