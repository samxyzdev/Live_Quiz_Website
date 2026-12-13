import { z } from "zod";
import { TimestampSchema } from "./fields";

export const MAX_QUESTIONS = 30;
export const QuizTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a quiz title.")
  .max(80);
export const ChoiceIndexSchema = z.int().min(0).max(3);

const choice = z.string().trim().min(1, "Enter an answer.").max(100);
export const ChoicesSchema = z
  .tuple([choice, choice, choice, choice])
  .refine(
    (choices) => new Set(choices.map((item) => item.toLowerCase())).size === 4,
    "Use four different answers.",
  );

const questionContent = {
  text: z.string().trim().min(1, "Enter a question.").max(200),
  diagram: z.string().trim().min(1).max(32),
  choices: ChoicesSchema,
};

export const CreateQuestionSchema = z.strictObject({
  ...questionContent,
  diagram: questionContent.diagram.default("custom"),
  correctIndex: ChoiceIndexSchema,
});

// The local editor uses "correct" and only renders these illustrations.
export const EditorQuestionSchema = z.strictObject({
  ...questionContent,
  diagram: z
    .enum(["queue", "stack", "tree", "network", "array", "search", "custom"])
    .default("custom"),
  correct: ChoiceIndexSchema,
});

export type EditorQuestion = z.infer<typeof EditorQuestionSchema>;

// The server assigns position = index + 1 when it inserts the questions.
export const CreateQuizSchema = z.strictObject({
  title: QuizTitleSchema,
  questions: z.array(CreateQuestionSchema).min(1).max(MAX_QUESTIONS),
});

export const QuizSchema = z.strictObject({
  id: z.uuid(),
  hostId: z.uuid(),
  title: QuizTitleSchema,
  createdAt: TimestampSchema,
});

// Parsing a stored question here strips the answer key before sending it to a player.
export const PlayerQuestionSchema = z.object({
  id: z.uuid(),
  quizId: z.uuid(),
  position: z.int().min(1).max(MAX_QUESTIONS),
  ...questionContent,
});

export const QuizQuestionSchema = z.strictObject({
  ...PlayerQuestionSchema.shape,
  correctIndex: ChoiceIndexSchema,
});

export type CreateQuestionInput = z.input<typeof CreateQuestionSchema>;
export type CreateQuizInput = z.input<typeof CreateQuizSchema>;
export type Quiz = z.infer<typeof QuizSchema>;
export type PlayerQuestion = z.infer<typeof PlayerQuestionSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
