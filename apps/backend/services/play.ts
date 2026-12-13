import { PlayerQuestionSchema, type SubmitAnswerInput } from "@repo/zod";
import {
  and,
  db,
  eq,
  isNull,
  participantAnswers,
  quizQuestions,
  quizRooms,
  roomParticipants,
} from "database";
import { ApiError } from "../utilities/http";

function staleQuestion() {
  return new ApiError(409, "stale_question", "Resume the quiz to get the current question.");
}

// One transaction handles opening, reconnecting, timing out and submitting.
// Only requests for the same player serialize while the room is live.
export async function advance(roomId: string, playerId: string, input?: SubmitAnswerInput) {
  return db.transaction(async (tx) => {
    const [room] = await tx.select().from(quizRooms).where(eq(quizRooms.id, roomId)).for("share");
    if (!room) throw new ApiError(404, "room_not_found", "Room not found.");
    if (room.status !== "live") throw new ApiError(409, "room_not_live", "The room is not live.");

    const [player] = await tx
      .select()
      .from(roomParticipants)
      .where(and(eq(roomParticipants.id, playerId), eq(roomParticipants.roomId, room.id)))
      .for("update");
    if (!player) throw new ApiError(403, "not_joined", "Join this room before playing.");
    if (player.finishedAt) {
      if (input) throw staleQuestion();
      return { state: "completed", finishedAt: player.finishedAt };
    }

    // A left join keeps unopened questions. Completed rows no longer qualify.
    const [current, next] = await tx
      .select({ question: quizQuestions, answer: participantAnswers })
      .from(quizQuestions)
      .leftJoin(
        participantAnswers,
        and(
          eq(participantAnswers.questionId, quizQuestions.id),
          eq(participantAnswers.participantId, player.id),
        ),
      )
      .where(and(eq(quizQuestions.quizId, room.quizId), isNull(participantAnswers.completedAt)))
      .orderBy(quizQuestions.position)
      .limit(2);

    if (!current) throw new ApiError(409, "no_question", "This quiz has no remaining question.");
    if (input && (!current.answer || input.questionId.toLowerCase() !== current.question.id))
      throw staleQuestion();

    const now = new Date();
    let previous;
    if (current.answer) {
      const expired = now >= current.answer.deadlineAt;
      const selectedIndex = expired ? null : input?.selectedIndex;
      if (selectedIndex === undefined) {
        return {
          state: "question",
          question: PlayerQuestionSchema.parse(current.question),
          deadlineAt: current.answer.deadlineAt,
          serverTime: now,
        };
      }
      const [closed] = await tx
        .update(participantAnswers)
        .set({ selectedIndex, completedAt: now })
        .where(
          and(
            eq(participantAnswers.participantId, player.id),
            eq(participantAnswers.questionId, current.question.id),
            isNull(participantAnswers.completedAt),
          ),
        )
        .returning({ id: participantAnswers.questionId });
      if (!closed) throw staleQuestion();
      previous = { questionId: closed.id, status: expired ? "timed_out" : "answered" };
    }

    const upcoming = current.answer ? next : current;
    if (!upcoming) {
      await tx.update(roomParticipants).set({ finishedAt: now }).where(eq(roomParticipants.id, player.id));
      return { state: "completed", finishedAt: now, previous };
    }

    const question = PlayerQuestionSchema.parse(upcoming.question);
    const deadlineAt = new Date(now.getTime() + room.secondsPerQuestion * 1000);
    await tx.insert(participantAnswers).values({
      participantId: player.id,
      quizId: room.quizId,
      questionId: question.id,
      startedAt: now,
      deadlineAt,
    });
    return { state: "question", question, deadlineAt, serverTime: now, previous };
  });
}
