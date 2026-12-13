import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  quizzes: {
    questions: r.many.quizQuestions(),
    rooms: r.many.quizRooms(),
  },
  quizQuestions: {
    quiz: r.one.quizzes({
      from: r.quizQuestions.quizId,
      to: r.quizzes.id,
      optional: false,
    }),
    answers: r.many.participantAnswers(),
  },
  quizRooms: {
    quiz: r.one.quizzes({
      from: r.quizRooms.quizId,
      to: r.quizzes.id,
      optional: false,
    }),
    participants: r.many.roomParticipants(),
  },
  roomParticipants: {
    room: r.one.quizRooms({
      from: r.roomParticipants.roomId,
      to: r.quizRooms.id,
      optional: false,
    }),
    answers: r.many.participantAnswers(),
  },
  participantAnswers: {
    participant: r.one.roomParticipants({
      from: r.participantAnswers.participantId,
      to: r.roomParticipants.id,
      optional: false,
    }),
    question: r.one.quizQuestions({
      from: r.participantAnswers.questionId,
      to: r.quizQuestions.id,
      optional: false,
    }),
  },
}));
