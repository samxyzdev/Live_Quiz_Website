import cookieParser from "cookie-parser";
import type { Request, Response } from "express";
import { QuizRoomSchema } from "@repo/zod";
import { ApiError } from "../utilities/http";

const lifetime = 7 * 24 * 60 * 60 * 1000;
// Local development and Compose can share a hostname but use different databases.
const hostKey = process.env.QUIZ_HOST_COOKIE || "quiz_host";
const playerKey = (roomId: string) => "quiz_player_" + roomId;

// cookie-parser verifies the value. Include the name in that value as well so
// renaming a signed player cookie cannot turn it into a host or another room.
function readId(signed: unknown, key: string): string | undefined {
  if (typeof signed !== "string") return;
  const [name, id, expires, extra] = signed.split(".");
  if (name !== key || !id || extra !== undefined || !(Number(expires) > Date.now())) return;
  return id;
}

function writeId(res: Response, key: string, id: string) {
  res.cookie(key, [key, id, Date.now() + lifetime].join("."), {
    signed: true,
    httpOnly: true,
    secure: res.app.enabled("secureCookies"),
    sameSite: "lax",
    maxAge: lifetime,
    path: "/api/v1",
  });
}

export function hostId(req: Request) {
  return readId(req.signedCookies[hostKey], hostKey);
}

export function saveHost(res: Response, id: string) {
  writeId(res, hostKey, id);
}

export function playerId(req: Request, roomId: string) {
  const key = playerKey(roomId);
  return readId(req.signedCookies[key], key);
}

export function savePlayer(res: Response, roomId: string, id: string) {
  writeId(res, playerKey(roomId), id);
}

export function requireId(id: string | undefined, role: "host" | "player") {
  if (!id) throw new ApiError(401, "session_required", "A valid " + role + " session is required.");
  return id;
}

export function roomContext(req: Request) {
  const roomId = QuizRoomSchema.shape.id.parse(req.params.roomId).toLowerCase();
  return { roomId, viewer: { hostId: hostId(req), playerId: playerId(req, roomId) } };
}

// HTTP upgrade requests bypass Express middleware. Verify the same signed cookies.
export function socketViewer(header: string | undefined, roomId: string, secret: string) {
  const cookies = header?.split(";").map((part) => part.trim()) ?? [];
  function verified(key: string) {
    const raw = cookies.find((part) => part.startsWith(key + "="))?.slice(key.length + 1);
    if (!raw) return;
    const value = decodeURIComponent(raw);
    if (!value.startsWith("s:")) return;
    return readId(cookieParser.signedCookie(value, secret), key);
  }
  return { hostId: verified(hostKey), playerId: verified(playerKey(roomId)) };
}
