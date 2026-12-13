import type { CreateQuizInput } from "@repo/zod";
import { and, db, desc, eq, quizQuestions, quizzes } from "database";
import { ApiError } from "../utilities/http";

const fields = { id: quizzes.id, title: quizzes.title, createdAt: quizzes.createdAt };

export async function createQuiz(hostId: string, { title, questions }: CreateQuizInput) {
  return db.transaction(async (tx) => {
    const [quiz] = await tx.insert(quizzes).values({ hostId, title }).returning(fields);
    if (!quiz) throw new Error("Quiz insert failed");
    await tx
      .insert(quizQuestions)
      .values(questions.map((question, index) => ({ ...question, quizId: quiz.id, position: index + 1 })));
    return { ...quiz, questionCount: questions.length };
  });
}

export function listQuizzes(hostId: string) {
  return db.select(fields).from(quizzes).where(eq(quizzes.hostId, hostId)).orderBy(desc(quizzes.createdAt));
}

export async function ownedQuiz(hostId: string, quizId: string) {
  const [quiz] = await db
    .select(fields)
    .from(quizzes)
    .where(and(eq(quizzes.id, quizId), eq(quizzes.hostId, hostId)));
  if (!quiz) throw new ApiError(404, "quiz_not_found", "Quiz not found for this host.");
  return quiz;
}

export async function quizDetails(hostId: string, quizId: string) {
  const quiz = await ownedQuiz(hostId, quizId);
  const questions = await db
    .select()
    .from(quizQuestions)
    .where(eq(quizQuestions.quizId, quizId))
    .orderBy(quizQuestions.position);
  return { ...quiz, questions };
}
