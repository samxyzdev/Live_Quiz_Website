import { afterEach, expect, spyOn, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { Client } from "pg";

// Exercise Drizzle's real query builder and row mapping without connecting to a server.
process.env.DATABASE_URL ??= "postgres://localhost/quiz_test";
const { db, joinRoom } = await import("../index.ts");
const roomId = randomUUID();
const quizId = randomUUID();
const timestamp = "2026-01-01 12:00:00+00";
const room = [
  roomId,
  quizId,
  "8F3K",
  "waiting",
  "30",
  "2",
  timestamp,
  null,
  null,
];
const player = (id, name = null) => [id, roomId, quizId, name, timestamp, null];
let connection;

afterEach(() => connection?.mockRestore());

function mockQueries(...results) {
  const client = new Client();
  const calls = [];
  client.release = () => {};
  client.query = async ({ text }, params) => {
    calls.push({ text, params });
    if (["begin", "commit", "rollback"].includes(text)) return { rows: [] };
    const result = results.shift();
    if (!result) throw new Error("Unexpected statement: " + text);
    return { rows: typeof result === "function" ? result(params) : result };
  };
  connection = spyOn(db.$client, "connect").mockResolvedValue(client);
  return calls;
}

test("QR joins assign independent UUIDs with no required name", async () => {
  const inserted = ([id, , , name]) => [player(id, name)];
  const calls = mockQueries(
    [room],
    [["0"]],
    inserted,
    [room],
    [["1"]],
    inserted,
  );
  const first = await joinRoom({ roomId });
  const second = await joinRoom({ roomId });
  expect(first.ok && second.ok).toBe(true);
  expect(first.participant.id).toMatch(
    /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
  );
  expect(second.participant.id).not.toBe(first.participant.id);
  expect(first.participant.displayName).toBeNull();
  expect(calls[1].text).toContain("for update");
  expect(calls[1].params).toEqual([roomId, "waiting", "live"]);
  expect(calls[3].params).toEqual([first.participant.id, roomId, quizId, null]);
  expect(calls.at(-1).text).toBe("commit");
});

test("a returning player keeps their seat without a second insert", async () => {
  const previous = randomUUID();
  const calls = mockQueries([room], [player(previous)]);
  const result = await joinRoom({ roomId }, previous);
  expect(result.resumed).toBe(true);
  expect(result.participant.id).toBe(previous);
  expect(calls[2].params).toEqual([roomId, previous]);
  expect(calls.some(({ text }) => text.startsWith("insert"))).toBe(false);
});

test("a full room rejects a new player joining by short code", async () => {
  const calls = mockQueries([room], [["2"]]);
  expect(await joinRoom({ code: " 8f3k " })).toEqual({
    ok: false,
    reason: "room_full",
  });
  expect(calls[1].params).toEqual(["8F3K", "waiting", "live"]);
});

test("a missing or inactive room cannot be joined", async () => {
  mockQueries([]);
  expect(await joinRoom({ roomId })).toEqual({
    ok: false,
    reason: "room_unavailable",
  });
});
