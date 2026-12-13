import assert from "node:assert/strict";

// Each client owns a separate cookie jar, just like a browser.
function client(api) {
  const cookies = new Map();
  return async function request(method, path, status, data) {
    const cookie = [...cookies.values()].join("; ");
    const response = await api(
      new Request("http://localhost:3000/api/v1" + path, {
        method,
        headers: { cookie, "content-type": "application/json" },
        body: data === undefined ? undefined : JSON.stringify(data),
      }),
    );
    const body = await response.json();
    assert.equal(
      response.status,
      status,
      method + " " + path + " returned " + response.status + " " + (body.code ?? ""),
    );
    for (const header of response.headers.getSetCookie()) {
      const value = header.split(";")[0];
      cookies.set(value.split("=")[0], value);
    }
    return body.data;
  };
}

export async function checkFlow(api, expireOpenAnswer) {
  const host = client(api);
  const first = client(api);
  const second = client(api);
  const stranger = client(api);
  const input = {
    title: "Two questions",
    questions: [
      { text: "2 + 2?", choices: ["1", "2", "3", "4"], correctIndex: 3 },
      { text: "3 + 3?", choices: ["6", "7", "8", "9"], correctIndex: 0 },
    ],
  };
  const quiz = await host("POST", "/quizzes", 201, input);
  assert.equal(quiz.questionCount, 2);
  assert.equal((await host("GET", "/quizzes", 200))[0].id, quiz.id);
  assert.equal((await host("GET", "/quizzes/" + quiz.id, 200)).questions[0].correctIndex, 3);
  const settings = { quizId: quiz.id, maxPlayers: 2, secondsPerQuestion: 30 };
  const room = await host("POST", "/rooms", 201, settings);
  assert.match(room.code, /^[A-Z0-9]{4}$/);
  await host("POST", "/rooms", 409, { ...settings, code: room.code });
  const path = "/rooms/" + room.id;
  const qr = { roomId: room.id };
  const code = { code: room.code.toLowerCase() };

  await stranger("POST", "/quizzes", 201, input);
  await stranger("GET", "/quizzes/" + quiz.id, 404);
  await stranger("POST", path + "/start", 403);
  await stranger("POST", "/rooms", 404, settings);
  const a = await first("POST", "/rooms/join", 201, qr);
  const b = await second("POST", "/rooms/join", 201, { ...code, displayName: " Sam " });
  assert.equal(a.participant.displayName, null);
  assert.equal(b.participant.displayName, "Sam");
  assert.notEqual(a.participant.id, b.participant.id);
  const resumed = await first("POST", "/rooms/join", 200, code);
  assert.equal(resumed.participant.id, a.participant.id);
  await stranger("POST", "/rooms/join", 409, qr);
  assert.equal((await host("GET", path, 200)).playerCount, 2);
  await first("POST", path + "/play", 409);
  await host("POST", path + "/start", 200);
  await host("POST", path + "/start", 409);

  const one = await first("POST", path + "/play", 200);
  assert.equal(one.question.position, 1);
  assert.equal("correctIndex" in one.question, false);
  assert.equal((await first("POST", path + "/play", 200)).deadlineAt, one.deadlineAt);
  const answer = { questionId: one.question.id, selectedIndex: 3 };
  await second("POST", path + "/answers", 409, answer);
  const two = await first("POST", path + "/answers", 200, answer);
  assert.equal(two.question.position, 2);
  assert.equal("correctIndex" in two.question, false);
  await first("POST", path + "/answers", 409, answer);
  assert.equal((await first("POST", path + "/play", 200)).deadlineAt, two.deadlineAt);
  const done = await first("POST", path + "/answers", 200, { questionId: two.question.id, selectedIndex: 0 });
  assert.equal(done.state, "completed");
  await first("GET", path + "/review", 409);
  await first("GET", path + "/results", 409);

  const same = await second("POST", path + "/play", 200);
  assert.equal(same.question.id, one.question.id);
  await expireOpenAnswer(b.participant.id);
  const late = await second("POST", path + "/answers", 200, answer);
  assert.equal(late.previous.status, "timed_out");
  assert.equal(late.question.position, 2);
  await expireOpenAnswer(b.participant.id);
  assert.equal((await second("POST", path + "/play", 200)).state, "completed");
  const standings = await second("GET", path + "/leaderboard", 200);
  assert.equal(standings.me.score, 0);
  assert.equal(standings.me.rank, 2);
  assert.equal(standings.me.completedCount, 2);

  await host("POST", path + "/finish", 200);
  await first("POST", path + "/play", 409);
  await stranger("POST", "/rooms/join", 404, qr);
  assert.equal((await first("GET", path + "/results", 200)).me.score, 2000);
  const review = await second("GET", path + "/review", 200);
  assert.equal(review[0].selectedIndex, null);
  assert.equal(review[0].correctIndex, 3);

  const reused = await host("POST", "/rooms", 201, { ...settings, code: room.code });
  assert.notEqual(reused.id, room.id);
  await stranger("POST", "/rooms/join", 404, qr);
  await host("POST", "/rooms/" + reused.id + "/cancel", 200);
  await stranger("POST", "/rooms/join", 404, code);

  const finalRoom = await host("POST", "/rooms", 201, settings);
  const finalPath = "/rooms/" + finalRoom.id;
  const idle = await first("POST", "/rooms/join", 201, { roomId: finalRoom.id });
  await host("POST", finalPath + "/start", 200);
  await first("POST", finalPath + "/play", 200);
  await expireOpenAnswer(idle.participant.id);
  await host("POST", finalPath + "/finish", 200);
  assert.equal((await first("GET", finalPath + "/results", 200)).me.completedCount, 1);
  assert.equal((await first("GET", path + "/results", 200)).me.score, 2000);
}
