import { expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import express from "express";
import { savePlayer } from "../middleware/session";
import { testClient } from "./request";

process.env.DATABASE_URL ??= "postgres://localhost/unused_test";
const origin = "http://localhost:5173";
const secret = randomUUID();
const secondOrigin = "https://quiz.example";
process.env.COOKIE_SECRET = secret;
process.env.CORS_ORIGINS = ` ${origin}, , ${secondOrigin} `;
process.env.SERVER_PORT = "3000";
const { app } = await import("../index");
const api = testClient(app);
const base = "http://localhost:3000/api/v1";
const roomId = randomUUID();
const room = "/rooms/" + roomId;

function post(path: string, input: unknown, cookie = "") {
  return api(
    new Request(base + path, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify(input),
    }),
  );
}

async function playerCookie() {
  const issuer = express();
  issuer.use(cookieParser(secret));
  issuer.get("/", (_req, res) => {
    savePlayer(res, roomId, randomUUID());
    res.sendStatus(204);
  });
  const response = await testClient(issuer)(new Request("http://localhost/"));
  return response.headers.get("set-cookie")!;
}

test("health is public and CORS allows credentialed preflight for the frontend", async () => {
  const health = await api(new Request(base + "/health"));
  expect(health.status).toBe(200);
  expect(health.headers.has("x-powered-by")).toBe(false);
  const preflight = await api(
    new Request(base + "/quizzes", {
      method: "OPTIONS",
      headers: { origin, "access-control-request-method": "POST" },
    }),
  );
  expect(preflight.status).toBe(204);
  expect(preflight.headers.get("access-control-allow-origin")).toBe(origin);
  expect(preflight.headers.get("access-control-allow-credentials")).toBe("true");
  expect(preflight.headers.get("access-control-allow-headers")).toContain("Content-Type");
});

test("CORS accepts additional comma-separated origins and same-origin requests", async () => {
  const response = await api(new Request(base + "/health", { headers: { origin: secondOrigin } }));
  expect(response.status).toBe(200);
  expect(response.headers.get("access-control-allow-origin")).toBe(secondOrigin);
  expect(response.headers.get("access-control-allow-credentials")).toBe("true");
  const local = await api(new Request(base + "/health", { headers: { origin: new URL(base).origin } }));
  expect(local.status).toBe(200);
});

test("CORS blocks another origin before any write", async () => {
  const denied = await api(
    new Request(base + "/quizzes", { method: "POST", headers: { origin: "https://wrong.example" } }),
  );
  expect(denied.status).toBe(403);
  expect(denied.headers.has("access-control-allow-origin")).toBe(false);
  expect((await api(new Request(base + "/unknown"))).status).toBe(404);
  expect((await post("/health", {})).status).toBe(405);
});

test("JSON parser and routing errors keep the API response format", async () => {
  const body = { method: "POST", body: "{" };
  expect((await api(new Request(base + "/quizzes", body))).status).toBe(415);
  const invalid = await api(
    new Request(base + "/quizzes", { ...body, headers: { "content-type": "application/json" } }),
  );
  expect(invalid.status).toBe(400);
  expect(await invalid.json()).toMatchObject({ code: "invalid_json" });
  const large = await post("/quizzes", { title: "x".repeat(128 * 1024) });
  expect(large.status).toBe(413);
  expect(await large.json()).toMatchObject({ success: false, code: "body_too_large" });
  expect((await api(new Request(base + "/rooms/%FF"))).status).toBe(400);
  expect((await api(new Request(base + "/rooms/join"))).status).toBe(405);
});

test("shared quiz schemas report field paths for invalid submissions", async () => {
  const empty = await post("/quizzes", { title: "Quiz", questions: [] });
  expect(empty.status).toBe(400);
  expect(await empty.json()).toMatchObject({ code: "invalid_input", issues: [{ path: ["questions"] }] });
  expect((await post("/rooms/join", { roomId, participantId: randomUUID() })).status).toBe(400);
  expect((await post("/rooms/join", { roomId, code: "TEST" })).status).toBe(400);
  expect((await post("/rooms/not-a-uuid/play", {})).status).toBe(400);
});

test("unsigned guest identities and host commands without cookies are rejected", async () => {
  expect((await post("/rooms", { quizId: randomUUID() })).status).toBe(401);
  expect((await post(room + "/start", {})).status).toBe(401);
  expect((await post(room + "/play", {}, "quiz_player_" + roomId + "=" + randomUUID())).status).toBe(401);
});

test("cookie-parser signatures bind a guest to the correct role and room", async () => {
  const issued = await playerCookie();
  expect(issued).toContain("HttpOnly");
  expect(issued).toContain("SameSite=Lax");
  expect(issued).toContain("Max-Age=604800");
  expect(issued).toContain("Path=/api/v1");
  const cookie = issued.split(";")[0]!;
  expect(decodeURIComponent(cookie.split("=")[1]!)).toStartWith("s:");
  expect((await post(room + "/play", {}, cookie + "x")).status).toBe(401);
  expect((await post(room + "/start", {}, cookie.replace("quiz_player_" + roomId, "quiz_host"))).status).toBe(
    401,
  );
  const other = randomUUID();
  expect((await post("/rooms/" + other + "/play", {}, cookie.replace(roomId, other))).status).toBe(401);
});

test("a signed player cannot set score, time, identity or a missing selection", async () => {
  const cookie = (await playerCookie()).split(";")[0];
  const answer = { questionId: randomUUID(), selectedIndex: 0 };
  for (const extra of [
    { participantId: randomUUID() },
    { score: 1000 },
    { completedAt: new Date() },
    { selectedIndex: null },
  ]) {
    const res = await post(room + "/answers", { ...answer, ...extra }, cookie);
    expect(res.status).toBe(400);
    expect(res.headers.get("cache-control")).toBe("no-store");
  }
});
