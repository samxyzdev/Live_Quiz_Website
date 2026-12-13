import { isIPv4 } from "node:net";
import { roomHub } from "websocket";
import type { Request, Response } from "express";
import { CreateRoomRequestSchema, JoinRoomSchema } from "@repo/zod";
import { hostId, playerId, requireId, roomContext, savePlayer } from "../middleware/session";
import { changeRoom, createRoom, joinQuizRoom, lobby, type RoomAction } from "../services/rooms";
import { success } from "../utilities/http";

export async function create(req: Request, res: Response) {
  const owner = requireId(hostId(req), "host");
  const input = CreateRoomRequestSchema.parse(req.body);
  success(res, await createRoom(owner, input), 201);
}

export async function join(req: Request, res: Response) {
  const input = JoinRoomSchema.parse(req.body);
  const { participant, resumed } = await joinQuizRoom(input, (id) => playerId(req, id));
  savePlayer(res, participant.roomId, participant.id);
  if (!resumed) roomHub.refresh(participant.roomId);
  success(res, { participant, resumed }, resumed ? 200 : 201);
}

export async function details(req: Request, res: Response) {
  const { roomId, viewer } = roomContext(req);
  const room = await lobby(roomId, viewer);
  const lanIp = process.env.QUIZ_LAN_IP;
  if (room.isHost && lanIp && isIPv4(lanIp)) {
    success(res, { ...room, lanIp });
    return;
  }
  success(res, room);
}

export function transition(action: RoomAction) {
  return async (req: Request, res: Response) => {
    const { roomId, viewer } = roomContext(req);
    const room = await changeRoom(requireId(viewer.hostId, "host"), roomId, action);
    roomHub.refresh(roomId);
    success(res, room);
  };
}
