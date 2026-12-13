import {
  LiveSnapshotSchema,
  type JoinRoomInput,
  type QuizRoom,
  type RoomParticipant,
  type Leaderboard,
  type LiveSnapshot,
} from "@repo/zod";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function message(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Could not reach the quiz server. Check your connection and try again.";
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch("/api/v1" + path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "include",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok || !result.success)
    throw new ApiError(result.code, result.message);
  return result.data;
}

export type LiveRoom = Pick<
  QuizRoom,
  "id" | "code" | "maxPlayers" | "secondsPerQuestion" | "status"
> & {
  title: string;
  questionCount: number;
  isHost: boolean;
  lanIp?: string;
};

export function join(input: JoinRoomInput) {
  return api<{ participant: Pick<RoomParticipant, "roomId" | "id"> }>(
    "/rooms/join",
    input,
  );
}

export async function getSnapshot(roomId: string): Promise<LiveSnapshot> {
  const { leaderboard, status } = await api<{
    leaderboard: Leaderboard;
    status: QuizRoom["status"];
  }>("/rooms/" + roomId + "/leaderboard");
  return LiveSnapshotSchema.parse({
    type: "room.snapshot",
    roomId,
    status,
    leaderboard,
  });
}

export function guestLabel(id: string) {
  return "Player " + id.slice(0, 6).toUpperCase();
}

export function joinLink(roomId: string, lanIp?: string) {
  const url = new URL(
    "/play/" + roomId,
    import.meta.env.VITE_PUBLIC_ORIGIN || location.origin,
  );
  const address = lanIp || import.meta.env.QUIZ_LAN_IP;
  if (address && isLoopback(url)) url.hostname = address;
  return url;
}

export function isLoopback(url: URL) {
  return ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(url.hostname);
}
