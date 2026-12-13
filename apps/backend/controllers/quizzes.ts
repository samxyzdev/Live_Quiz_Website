import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { CreateQuizSchema, QuizSchema } from "@repo/zod";
import { hostId, requireId, saveHost } from "../middleware/session";
import { createQuiz, listQuizzes, quizDetails } from "../services/quizzes";
import { success } from "../utilities/http";

export async function create(req: Request, res: Response) {
  const input = CreateQuizSchema.parse(req.body);
  const owner = hostId(req) ?? randomUUID();
  const quiz = await createQuiz(owner, input);
  saveHost(res, owner);
  success(res, quiz, 201);
}

export async function list(req: Request, res: Response) {
  success(res, await listQuizzes(requireId(hostId(req), "host")));
}

export async function details(req: Request, res: Response) {
  const quizId = QuizSchema.shape.id.parse(req.params.quizId);
  success(res, await quizDetails(requireId(hostId(req), "host"), quizId));
}
