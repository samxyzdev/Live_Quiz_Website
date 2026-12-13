import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { routes } from "../build/server/index.js";

// Use the route manifest from the production build, with browser storage isolated per test.
function browserStorage() {
  const entries = new Map();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
}

function routeTree(parentId) {
  return Object.values(routes)
    .filter((route) => route.parentId === parentId)
    .map(({ id, path, index, module }) => ({
      id,
      path,
      index,
      Component: module.default,
      loader: module.clientLoader,
      action: module.clientAction,
      children: index ? undefined : routeTree(id),
    }));
}

async function openQuiz(t) {
  for (const name of ["sessionStorage", "localStorage"]) {
    Object.defineProperty(globalThis, name, {
      value: browserStorage(),
      configurable: true,
    });
  }
  const router = createMemoryRouter(routeTree());
  t.after(() => router.dispose());
  if (!router.state.initialized) {
    await new Promise((resolve) => {
      const off = router.subscribe((state) => {
        if (state.initialized) {
          off();
          resolve();
        }
      });
    });
  }
  const go = async (path, values) => {
    const formData = new FormData();
    for (const [key, value] of Object.entries(values ?? {}))
      formData.set(key, value);
    await router.navigate(path, values && { formMethod: "post", formData });
    assert.equal(router.state.errors, null);
    return router.state.location.pathname;
  };
  return {
    go,
    round: () => router.state.loaderData["routes/room"],
    code: () => router.state.loaderData["routes/create"].code,
    render: () =>
      renderToStaticMarkup(createElement(RouterProvider, { router })),
  };
}

function checkBrand(markup) {
  const icon = routes.root.module.links().find(({ rel }) => rel === "icon");
  assert.ok(icon?.href);
  assert.notEqual(icon.href, "/quiz.svg");
  assert.ok(markup.includes('src="' + icon.href + '"'));
  assert.match(markup, /aria-label="Live Quiz home"/);
}

test("home offers hosting and joining without loading or resuming a quiz", async (t) => {
  const { go, render, round } = await openQuiz(t);
  const home = render();
  checkBrand(home);
  assert.equal(round(), undefined);
  assert.match(home, /href="\/create"/);
  assert.match(home, /href="\/join"/);
  assert.match(home, /Try demo/);
  assert.doesNotMatch(home, /role="timer"|automation in a pharmacy|Submit/);

  assert.equal(await go("/join", { intent: "demo" }), "/lobby");
  assert.equal(round().room.code, "8F3K");
  await go("/lobby", { intent: "continue" });
  await go("/quiz", { index: 0, choice: 2 });
  await go("/");
  assert.equal(round(), undefined);
  assert.doesNotMatch(render(), /role="timer"|Submit/);
  await go("/quiz");
  assert.deepEqual(round().answers, [2]);
});

test("the pharmacy demo starts at question one and ignores duplicate submissions", async (t) => {
  const { go, round, render } = await openQuiz(t);
  await go("/quiz");
  assert.match(render(), /automation in a pharmacy/);
  assert.equal(round().room.questions.length, 30);
  assert.deepEqual(round().answers, []);
  assert.equal(round().selection, undefined);
  assert.equal(await go("/quiz", { index: 0, choice: 2 }), "/quiz");
  assert.deepEqual(round().answers, [2]);
  assert.ok(render().includes(round().room.questions[1].text));
  assert.equal(round().selection, undefined);
  assert.equal(await go("/quiz", { index: 0, choice: 3 }), "/quiz");
  assert.deepEqual(round().answers, [2]);
  assert.equal(await go("/lobby", { intent: "restart" }), "/quiz");
  assert.deepEqual(round().answers, []);
  assert.equal(round().selection, undefined);
});

test("each answer opens the next question until the final results and review", async (t) => {
  const { go, round, render } = await openQuiz(t);
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        success: false,
        code: "room_unavailable",
        message: "Room not found or closed.",
      },
      { status: 404 },
    ),
  );
  await go("/join", { code: "0000", name: "Player" });
  assert.match(render(), /Room not found/);
  assert.equal(await go("/join", { code: "8f3k", name: "Player" }), "/lobby");
  const questions = round().room.questions;
  assert.equal(questions.length, 30);
  assert.equal(new Set(questions.map((q) => q.text)).size, 30);
  // The four classroom quiz answers on slide 38.
  const answer = (i) => questions[i].choices[questions[i].correct];
  assert.equal(answer(10), "float");
  assert.equal(answer(13), "The integer 25");
  assert.equal(answer(23), "MED");
  assert.equal(answer(12), "str");
  assert.equal(await go("/lobby", { intent: "continue" }), "/quiz");
  for (const [i, q] of questions.entries()) {
    assert.ok(render().includes(renderToStaticMarkup(q.text)));
    assert.equal(round().selection, undefined);
    assert.ok(round().deadline > Date.now());
    const path = await go("/quiz", { index: i, choice: q.correct });
    assert.equal(path, i === questions.length - 1 ? "/waiting" : "/quiz");
    assert.equal(round().answers.length, i + 1);
  }
  assert.equal(round().deadline, undefined);
  await go("/results");
  assert.match(render(), /30,000 pts/);
  await go("/review");
  assert.match(render(), /30 of 30 correct/);
});

test("a timeout advances once with a fresh timer and standings stay optional", async (t) => {
  const { go, round, render } = await openQuiz(t);
  await go("/lobby", { intent: "restart" });
  const now = round().deadline + 1;
  t.mock.method(Date, "now", () => now);
  assert.equal(await go("/quiz", { index: 0 }), "/quiz");
  assert.deepEqual(round().answers, [null]);
  const deadline = now + round().room.seconds * 1000;
  assert.equal(round().deadline, deadline);
  await go("/leaderboard");
  assert.match(render(), /Live leaderboard/);
  assert.equal(await go("/lobby", { intent: "continue" }), "/quiz");
  assert.equal(round().deadline, deadline);
  assert.ok(render().includes(round().room.questions[1].text));
});

test("a code alone joins a room and invalid codes stay on the join form", async (t) => {
  const { go, round, render } = await openQuiz(t);
  assert.equal(await go("/join", { code: "8!3K" }), "/join");
  assert.match(render(), /four-character room code/);
  assert.equal(await go("/join", { code: "8f3k" }), "/lobby");
  assert.equal(round().name, "You");
  assert.equal(round().room.code, "8F3K");
});

test("custom rooms keep questions, enforce deadlines and accept a new local player", async (t) => {
  const { go, round, render, code } = await openQuiz(t);
  await go("/create");
  const question = {
    text: "What is 2 plus 2?",
    choices: ["2", "3", "4", "5"],
    correct: 2,
    diagram: "custom",
  };
  const setup = {
    intent: "preview",
    title: "Numbers",
    seconds: 15,
    capacity: 2,
    code: code(),
    immediate: "on",
  };
  await go("/create", { ...setup, questions: "{" });
  assert.match(render(), /Finish editing/);
  await go("/create", {
    ...setup,
    questions: JSON.stringify([{ ...question, correct: -1 }]),
  });
  assert.match(render(), /Finish editing/);
  assert.equal(
    await go("/create", { ...setup, questions: JSON.stringify([question]) }),
    "/quiz",
  );
  assert.equal(round().room.capacity, 2);
  assert.match(render(), /What is 2 plus 2/);
  t.mock.method(Date, "now", () => round().deadline + 1);
  assert.equal(await go("/quiz", { index: 0, choice: 2 }), "/waiting");
  assert.deepEqual(round().answers, [null]);
  t.mock.restoreAll();
  assert.equal(await go("/join", { name: "Sam", code: setup.code }), "/lobby");
  assert.equal(round().name, "Sam");
  assert.deepEqual(round().answers, []);
  assert.equal(round().room.title, "Numbers");
});

test("the default pharmacy quiz opens a live board and the QR URL joins without a name", async (t) => {
  const { go, render, round } = await openQuiz(t);
  await go("/quiz");
  const { title, questions } = round().room;
  await go("/create");
  assert.match(render(), /Python for Pharmacy · Unit 1/);
  assert.ok(render().includes(renderToStaticMarkup(JSON.stringify(questions))));
  const quizId = crypto.randomUUID();
  const id = crypto.randomUUID();
  const participantId = crypto.randomUUID();
  const room = {
    id,
    code: "2V6T",
    title,
    questionCount: 30,
    maxPlayers: 10,
    secondsPerQuestion: 30,
  };
  const base = "/api/v1/rooms/" + id;
  const posts = [];
  let joined = false;
  const ok = (data) => Response.json({ success: true, data });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (options.method === "POST") posts.push([url, JSON.parse(options.body)]);
    if (url === "/api/v1/quizzes") return ok({ id: quizId });
    if (url === "/api/v1/rooms") return ok(room);
    if (url === "/api/v1/rooms/join") {
      joined = true;
      return ok({ participant: { id: participantId, roomId: id } });
    }
    if (url === base) return ok({ ...room, isHost: !joined });
    if (url === base + "/leaderboard")
      return ok({ status: "waiting", leaderboard: [] });
    throw new Error("Unexpected endpoint " + url);
  });
  Object.defineProperty(globalThis, "location", {
    value: new URL("https://class.example"),
    configurable: true,
  });
  t.after(() => {
    delete globalThis.location;
  });
  const settings = {
    code: room.code,
    capacity: room.maxPlayers,
    seconds: room.secondsPerQuestion,
  };
  assert.equal(
    await go("/create", {
      ...settings,
      title,
      questions: JSON.stringify(questions),
    }),
    "/board/" + id,
  );
  checkBrand(render());
  assert.match(render(), /Scan to join the quiz/);
  assert.deepEqual(
    posts[0][1].questions,
    questions.map(({ correct, ...question }) => ({
      ...question,
      correctIndex: correct,
    })),
  );
  assert.equal(posts[1][1].quizId, quizId);
  posts.length = 0;
  assert.equal(await go("/create", { ...settings, quizId }), "/board/" + id);
  assert.equal(posts.length, 1);
  assert.equal(posts[0][0], "/api/v1/rooms");
  assert.equal(await go("/play/" + id), "/play/" + id);
  assert.deepEqual(posts.at(-1), ["/api/v1/rooms/join", { roomId: id }]);
  assert.match(render(), /Waiting for the host/);
  assert.ok(
    render().includes("Player " + participantId.slice(0, 6).toUpperCase()),
  );
});
