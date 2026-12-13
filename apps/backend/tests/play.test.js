import { afterEach, expect, spyOn, test } from "bun:test";
import { randomUUID } from "node:crypto";

process.env.DATABASE_URL ??= "postgres://localhost/unused_test";
const { db } = await import("database");
const { advance } = await import("../services/play");
const roomId = randomUUID();
const playerId = randomUUID();
const quizId = randomUUID();
const questionId = randomUUID();
const nextId = randomUUID();
const start = new Date(Date.now() - 10000).toISOString();
const deadline = new Date(Date.now() + 30000).toISOString();
const room = [roomId, quizId, "8F3K", "live", 30, 50, start, start, null];
const player = [playerId, roomId, quizId, null, start, null];
const content = ["Question", "custom", ["A", "B", "C", "D"], 0];
const current = (end = deadline) => [
  questionId,
  quizId,
  1,
  ...content,
  playerId,
  quizId,
  questionId,
  start,
  end,
  null,
  null,
];
const next = [nextId, quizId, 2, ...content, ...Array(7).fill(null)];
let connection;
afterEach(() => connection?.mockRestore());

// Supply PostgreSQL row arrays to the real Drizzle transaction and decoders.
function mockAttempt(remaining, ...writes) {
  const responses = [[room], [player], remaining, ...writes];
  const client = new db.$client.Client();
  const statements = [];
  client.release = () => {};
  client.query = async ({ text }, params) => {
    statements.push({ text, params });
    if (["begin", "commit", "rollback"].includes(text)) return { rows: [] };
    const rows = responses.shift();
    if (!rows) throw new Error("Unexpected statement " + text);
    return { rows };
  };
  connection = spyOn(db.$client, "connect").mockResolvedValue(client);
  return statements;
}

test("one transaction closes the answer and opens the next question without the answer key", async () => {
  const sql = mockAttempt([current(), next], [[questionId]], []);
  const result = await advance(roomId, playerId, { questionId, selectedIndex: 0 });
  expect(result.question.id).toBe(nextId);
  expect(result.question).not.toHaveProperty("correctIndex");
  expect(sql[1].text).toContain("for share");
  expect(sql[2].text).toContain("for update");
  expect(sql[4].text).toContain('"completed_at" is null');
  expect(sql[4].params[0]).toBe(0);
  expect(sql[5].params.slice(0, 3)).toEqual([playerId, quizId, nextId]);
  expect(sql.at(-1).text).toBe("commit");
});

test("reconnecting preserves the open deadline and performs no write", async () => {
  const sql = mockAttempt([current(), next]);
  const result = await advance(roomId, playerId);
  expect(result.deadlineAt.toISOString()).toBe(deadline);
  expect(sql.length).toBe(5);
});

test("a stale answer rolls back without touching the next question", async () => {
  const sql = mockAttempt([current(), next]);
  await expect(advance(roomId, playerId, { questionId: nextId, selectedIndex: 1 })).rejects.toMatchObject({
    code: "stale_question",
  });
  expect(sql.at(-1).text).toBe("rollback");
  expect(sql.length).toBe(5);
});

test("late answer on the last question records a timeout and completes the player", async () => {
  const sql = mockAttempt([current(new Date(Date.now() - 5000).toISOString())], [[questionId]], []);
  const result = await advance(roomId, playerId, { questionId, selectedIndex: 0 });
  expect(result.state).toBe("completed");
  expect(result.previous.status).toBe("timed_out");
  expect(sql[4].params[0]).toBeNull();
  expect(sql[5].text).toContain('update "room_participants"');
});
