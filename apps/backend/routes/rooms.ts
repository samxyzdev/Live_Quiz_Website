import { Router } from "express";
import * as rooms from "../controllers/rooms";
import * as play from "../controllers/play";
import { methodNotAllowed, requireJson } from "../utilities/http";

export const roomsRouter = Router();

roomsRouter.post("/", requireJson, rooms.create);
roomsRouter.all("/", methodNotAllowed);

roomsRouter.post("/join", requireJson, rooms.join);
roomsRouter.all("/join", methodNotAllowed);

roomsRouter.get("/:roomId", rooms.details);
roomsRouter.all("/:roomId", methodNotAllowed);

roomsRouter.post("/:roomId/start", rooms.transition("start"));
roomsRouter.all("/:roomId/start", methodNotAllowed);

roomsRouter.post("/:roomId/finish", rooms.transition("finish"));
roomsRouter.all("/:roomId/finish", methodNotAllowed);

roomsRouter.post("/:roomId/cancel", rooms.transition("cancel"));
roomsRouter.all("/:roomId/cancel", methodNotAllowed);

roomsRouter.post("/:roomId/play", play.current);
roomsRouter.all("/:roomId/play", methodNotAllowed);

roomsRouter.post("/:roomId/answers", requireJson, play.submit);
roomsRouter.all("/:roomId/answers", methodNotAllowed);

roomsRouter.get("/:roomId/leaderboard", play.leaderboard);
roomsRouter.all("/:roomId/leaderboard", methodNotAllowed);

roomsRouter.get("/:roomId/results", play.results);
roomsRouter.all("/:roomId/results", methodNotAllowed);

roomsRouter.get("/:roomId/review", play.review);
roomsRouter.all("/:roomId/review", methodNotAllowed);
