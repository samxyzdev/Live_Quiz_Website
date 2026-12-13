import { roomHub } from "websocket";
import type { Request, Response } from "express";
import { SubmitAnswerSchema } from "@repo/zod";
import { requireId, roomContext } from "../middleware/session";
import { advance } from "../services/play";
import { answerReview, standings } from "../services/results";
import { success } from "../utilities/http";

export async function current(req: Request, res: Response) {
  const { roomId, viewer } = roomContext(req);
  const result = await advance(roomId, requireId(viewer.playerId, "player"));
  if ("previous" in result && result.previous) roomHub.refresh(roomId);
  success(res, result);
}

export async function submit(req: Request, res: Response) {
  const { roomId, viewer } = roomContext(req);
  const player = requireId(viewer.playerId, "player");
  const answer = SubmitAnswerSchema.parse(req.body);
  const result = await advance(roomId, player, answer);
  roomHub.refresh(roomId);
  success(res, result);
}

export async function leaderboard(req: Request, res: Response) {
  const { roomId, viewer } = roomContext(req);
  success(res, await standings(roomId, viewer, false));
}

export async function results(req: Request, res: Response) {
  const { roomId, viewer } = roomContext(req);
  success(res, await standings(roomId, viewer, true));
}

export async function review(req: Request, res: Response) {
  const { roomId, viewer } = roomContext(req);
  success(res, await answerReview(roomId, requireId(viewer.playerId, "player")));
}
