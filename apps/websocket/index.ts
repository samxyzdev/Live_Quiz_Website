import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocket, WebSocketServer } from "ws";
import { LiveSnapshotSchema, QuizRoomSchema, type LiveSnapshot } from "@repo/zod";

type Options = {
  authorize: (req: IncomingMessage, roomId: string) => Promise<void>;
  snapshot: (roomId: string) => Promise<LiveSnapshot>;
};

type Room = {
  clients: Set<WebSocket>;
  dirty: boolean;
  publishing: boolean;
};

function reject(socket: Duplex, status: string) {
  if (!socket.destroyed)
    socket.end("HTTP/1.1 " + status + "\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
}

export class RoomHub {
  private static readonly instance = new RoomHub();
  static getInstance() {
    return RoomHub.instance;
  }

  private readonly rooms = new Map<string, Room>();
  private readonly pendingPong = new WeakSet<WebSocket>();
  private options?: Options;

  private constructor() {}

  attach(server: Server, options: Options) {
    if (this.options) throw new Error("RoomHub already attached");
    this.options = options;
    const wss = new WebSocketServer({
      noServer: true,
      clientTracking: false,
      maxPayload: 1024,
      perMessageDeflate: false,
    });

    const upgrade = async (req: IncomingMessage, socket: Duplex, head: Buffer) => {
      const fail = () => socket.destroy();
      socket.on("error", fail);
      const match = /^\/api\/v1\/rooms\/([^/]+)\/live$/.exec(req.url ?? "");
      const id = QuizRoomSchema.shape.id.safeParse(match?.[1]);
      if (!id.success) return reject(socket, "404 Not Found");
      const roomId = id.data.toLowerCase();
      try {
        await options.authorize(req, roomId);
      } catch {
        return reject(socket, "403 Forbidden");
      }
      if (socket.destroyed || this.options !== options) return fail();
      try {
        wss.handleUpgrade(req, socket, head, (ws) => {
          socket.off("error", fail);
          this.subscribe(roomId, ws);
        });
      } catch {
        fail();
      }
    };
    server.on("upgrade", upgrade);
    const heartbeat = setInterval(() => {
      for (const room of this.rooms.values()) {
        for (const ws of room.clients) {
          if (ws.readyState !== WebSocket.OPEN) continue;
          if (this.pendingPong.has(ws)) {
            ws.terminate();
          } else {
            this.pendingPong.add(ws);
            ws.ping();
          }
        }
      }
    }, 25000);
    heartbeat.unref();

    const detach = () => {
      if (this.options !== options) return;
      clearInterval(heartbeat);
      server.off("upgrade", upgrade);
      server.off("close", detach);
      for (const room of this.rooms.values()) {
        for (const ws of room.clients) ws.terminate();
      }
      this.rooms.clear();
      this.options = undefined;
      wss.close();
    };
    server.once("close", detach);
    return detach;
  }

  private subscribe(roomId: string, ws: WebSocket) {
    const room = this.rooms.get(roomId) ?? { clients: new Set<WebSocket>(), dirty: false, publishing: false };
    this.rooms.set(roomId, room);
    room.clients.add(ws);
    ws.on("pong", () => this.pendingPong.delete(ws));
    ws.on("error", () => ws.terminate());
    // Changes go through Express, which verifies the player, question and deadline.
    ws.on("message", () => ws.close(1008, "Read-only channel"));
    ws.once("close", () => {
      room.clients.delete(ws);
      if (!room.clients.size && this.rooms.get(roomId) === room) this.rooms.delete(roomId);
    });
    this.refresh(roomId);
  }

  // Coalesce simultaneous submissions. A slower read can never overwrite a newer score.
  refresh(roomId: string) {
    const room = this.rooms.get(roomId);
    if (!room || !this.options) return;
    room.dirty = true;
    if (room.publishing) return;
    room.publishing = true;
    void this.publish(roomId, room, this.options);
  }

  private async publish(roomId: string, room: Room, options: Options) {
    try {
      while (room.dirty && this.rooms.get(roomId) === room) {
        room.dirty = false;
        const data = LiveSnapshotSchema.parse(await options.snapshot(roomId));
        if (this.rooms.get(roomId) !== room) return;
        if (data.roomId !== roomId || data.leaderboard.some((entry) => entry.roomId !== roomId)) {
          throw new Error("Room mismatch");
        }
        const message = JSON.stringify(data);
        for (const ws of room.clients) {
          if (ws.readyState !== WebSocket.OPEN) continue;
          if (ws.bufferedAmount > 256 * 1024) ws.terminate();
          else ws.send(message);
        }
      }
    } catch {
      // Reconnection requests a fresh snapshot after a transient database failure.
      for (const ws of room.clients) ws.close(1011, "Standings unavailable");
    } finally {
      room.publishing = false;
    }
  }
}

export const roomHub = RoomHub.getInstance();
