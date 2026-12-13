import { Router } from "express";
import * as quizzes from "../controllers/quizzes";
import { methodNotAllowed, requireJson } from "../utilities/http";

export const quizzesRouter = Router();

quizzesRouter.get("/", quizzes.list);
quizzesRouter.post("/", requireJson, quizzes.create);
quizzesRouter.all("/", methodNotAllowed);

quizzesRouter.get("/:quizId", quizzes.details);
quizzesRouter.all("/:quizId", methodNotAllowed);
