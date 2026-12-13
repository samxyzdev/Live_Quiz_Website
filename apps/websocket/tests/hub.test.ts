import { expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { WebSocket } from "ws";
import { LiveSnapshotSchema, type LiveSnapshot } from "@repo/zod";
import { RoomHub, roomHub } from "../index";

test("one hub serves only authorized listeners and keeps room updates separate", async () => {
  expect(RoomHub.getInstance()).toBe(roomHub);
  const server = createServer();
  const first = randomUUID();
  const second = randomUUID();
  const clients: WebSocket[] = [];
  const published: string[] = [];
  let status: LiveSnapshot["status"] = "waiting";
  const options = {
    async authorize(_req: unknown, roomId: string) {
      if (roomId !== first && roomId !== second) throw new Error("Not joined");
    },
    async snapshot(roomId: string): Promise<LiveSnapshot> {
      published.push(roomId);
      return { type: "room.snapshot", roomId, status, leaderboard: [] };
    },
  };
  const detach = roomHub.attach(server, options);
  try {
    expect(() => roomHub.attach(server, options)).toThrow("already attached");
    const ready = once(server, "listening");
    server.listen(0, "127.0.0.1");
    await ready;
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing local port");
    const open = (id: string) => {
      const ws = new WebSocket("ws://127.0.0.1:" + address.port + "/api/v1/rooms/" + id + "/live");
      ws.on("error", () => {});
      clients.push(ws);
      return ws;
    };
    const read = async (ws: WebSocket) => {
      const [raw] = await once(ws, "message");
      return LiveSnapshotSchema.parse(JSON.parse(raw.toString()));
    };

    const unauthorized = open(randomUUID());
    await once(unauthorized, "error");
    expect(published).toEqual([]);

    const board = open(first);
    expect((await read(board)).status).toBe("waiting");
    const other = open(second);
    expect((await read(other)).roomId).toBe(second);

    status = "live";
    const update = read(board);
    roomHub.refresh(first);
    expect(await update).toMatchObject({ roomId: first, status: "live" });
    expect(published).toEqual([first, second, first]);

    const closed = once(board, "close");
    board.send(JSON.stringify({ score: 9000 }));
    expect((await closed)[0]).toEqual(1008);
    const reconnected = open(first);
    expect((await read(reconnected)).status).toBe("live");
  } finally {
    for (const client of clients) client.terminate();
    detach();
    server.close();
  }
});
