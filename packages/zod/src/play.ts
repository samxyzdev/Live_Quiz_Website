import { z } from "zod";
import { DisplayNameSchema, TimestampSchema } from "./fields";
import { ChoiceIndexSchema, MAX_QUESTIONS } from "./quiz";

// The session identifies the participant. Only the server records timeouts.
export const SubmitAnswerSchema = z.strictObject({
  questionId: z.uuid(),
  selectedIndex: ChoiceIndexSchema,
});

export const ParticipantAnswerSchema = z
  .strictObject({
    participantId: z.uuid(),
    quizId: z.uuid(),
    questionId: z.uuid(),
    startedAt: TimestampSchema,
    deadlineAt: TimestampSchema,
    selectedIndex: ChoiceIndexSchema.nullable(),
    completedAt: TimestampSchema.nullable(),
  })
  .refine(({ deadlineAt, startedAt }) => deadlineAt > startedAt, {
    path: ["deadlineAt"],
    message: "Deadline must be after the start.",
  })
  .refine(
    ({ completedAt, selectedIndex, startedAt, deadlineAt }) => {
      if (completedAt === null) return selectedIndex === null;
      if (selectedIndex === null) return completedAt >= deadlineAt;
      return completedAt >= startedAt && completedAt < deadlineAt;
    },
    {
      path: ["completedAt"],
      message:
        "Answers must be submitted before the deadline. Only timeouts can finish at or after it.",
    },
  );

const count = z.int().min(0).max(MAX_QUESTIONS);
export const LeaderboardEntrySchema = z
  .strictObject({
    roomId: z.uuid(),
    participantId: z.uuid(),
    displayName: DisplayNameSchema.nullable(),
    completedCount: count,
    correctCount: count,
    score: z.int().nonnegative(),
    rank: z.int().positive(),
  })
  .refine(
    ({ correctCount, completedCount }) => correctCount <= completedCount,
    {
      path: ["correctCount"],
      message: "Correct answers cannot exceed completed questions.",
    },
  )
  .refine(({ correctCount, score }) => score === correctCount * 1000, {
    path: ["score"],
    message: "Each correct answer earns 1,000 points.",
  });

export const LeaderboardSchema = z.array(LeaderboardEntrySchema);

export type SubmitAnswerInput = z.input<typeof SubmitAnswerSchema>;
export type ParticipantAnswer = z.infer<typeof ParticipantAnswerSchema>;
export type LeaderboardEntry = z.infer<typeof LeaderboardEntrySchema>;
export type Leaderboard = z.infer<typeof LeaderboardSchema>;
