import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import { LiveSnapshotSchema, type LiveSnapshot } from "@repo/zod";

function device(origin: string) {
  let cookie = "";
  return {
    async post<T = { id: string }>(path: string, data: unknown): Promise<T> {
      const res = await fetch(origin + "/api/v1" + path, {
        method: "POST",
        headers: { origin, cookie, "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      assert.ok(res.ok, path + " failed with status " + res.status);
      cookie = res.headers.getSetCookie()[0]?.split(";")[0] ?? cookie;
      return ((await res.json()) as { data: T }).data;
    },
    connect(roomId: string, from = origin) {
      return new WebSocket(origin.replace("http:", "ws:") + "/api/v1/rooms/" + roomId + "/live", {
        headers: { cookie, origin: from },
      });
    },
  };
}

function nextSnapshot(
  ws: WebSocket,
  matches: (data: LiveSnapshot) => boolean = () => true,
): Promise<LiveSnapshot> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Missing live update")), 3000);
    ws.onmessage = ({ data }) => {
      try {
        const update = LiveSnapshotSchema.parse(JSON.parse(String(data)));
        if (!matches(update)) return;
        clearTimeout(timeout);
        resolve(update);
      } catch (error) {
        reject(error);
      }
    };
    ws.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("WebSocket connection failed"));
    };
  });
}

async function rejected(ws: WebSocket) {
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Expected handshake rejection")), 3000);
      ws.onerror = () => {
        clearTimeout(timeout);
        resolve();
      };
      ws.onopen = () => {
        clearTimeout(timeout);
        reject(new Error("Unauthorized connection"));
      };
    });
  } finally {
    ws.close();
  }
}

export async function checkLiveRoom(server: Server) {
  if (!server.listening) await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = "http://127.0.0.1:" + address.port;
  const host = device(origin);
  const player = device(origin);
  const quiz = await host.post("/quizzes", {
    title: "Live updates",
    questions: [
      { text: "2 + 2?", choices: ["1", "2", "3", "4"], correctIndex: 3 },
      { text: "3 + 3?", choices: ["6", "7", "8", "9"], correctIndex: 0 },
    ],
  });
  const { id } = await host.post("/rooms", { quizId: quiz.id });
  const path = "/rooms/" + id;
  await rejected(player.connect(id));
  await rejected(host.connect(id, "https://unrelated.example"));
  const board = host.connect(id);
  try {
    assert.deepEqual((await nextSnapshot(board)).leaderboard, []);
    const joined = nextSnapshot(board);
    const { participant } = await player.post<{ participant: { id: string } }>("/rooms/join", { roomId: id });
    assert.equal((await joined).leaderboard[0]?.participantId, participant.id);
    const phone = player.connect(id);
    try {
      assert.equal((await nextSnapshot(phone)).status, "waiting");
      const started = nextSnapshot(phone);
      await host.post(path + "/start", {});
      assert.equal((await started).status, "live");
      const { question } = await player.post<{ question: { id: string } }>(path + "/play", {});
      const scored = nextSnapshot(board, (update) => update.leaderboard[0]?.completedCount === 1);
      const next = await player.post<{ question: { position: number } }>(path + "/answers", {
        questionId: question.id,
        selectedIndex: 3,
      });
      assert.equal(next.question.position, 2);
      assert.equal((await scored).leaderboard[0]?.score, 1000);
      const finished = nextSnapshot(phone, (update) => update.status === "finished");
      await host.post(path + "/finish", {});
      assert.equal((await finished).status, "finished");
    } finally {
      phone.close();
    }
  } finally {
    board.close();
  }
}
