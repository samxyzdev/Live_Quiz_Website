import { expect, test } from "bun:test";
import {
  CreateQuestionSchema,
  CreateQuizSchema,
  CreateRoomRequestSchema,
  CreateRoomSchema,
  JoinRoomSchema,
  LeaderboardSchema,
  ParticipantAnswerSchema,
  PlayerQuestionSchema,
  QuizQuestionSchema,
  QuizRoomSchema,
  QuizSchema,
  RoomParticipantSchema,
  SubmitAnswerSchema,
} from "../index";

const quizId = crypto.randomUUID();
const roomId = crypto.randomUUID();
const questionId = crypto.randomUUID();
const participantId = crypto.randomUUID();
const start = new Date("2026-01-01T10:00:00Z");
const deadline = new Date("2026-01-01T10:00:30Z");
const question = {
  text: "  First in, first out? ",
  choices: [" Stack", "Queue", "Graph", "Tree"],
  correctIndex: 1,
};

test("quiz creation trims content, applies defaults and keeps generated fields on the server", () => {
  const quiz = { title: "  Data structures  ", questions: [question] };
  const parsed = CreateQuizSchema.parse(quiz);
  expect(parsed.title).toBe("Data structures");
  expect(parsed.questions[0]).toEqual({
    text: "First in, first out?",
    diagram: "custom",
    choices: ["Stack", "Queue", "Graph", "Tree"],
    correctIndex: 1,
  });
  expect(
    CreateQuizSchema.safeParse({ ...quiz, hostId: participantId }).success,
  ).toBe(false);
  expect(CreateQuizSchema.safeParse({ ...quiz, title: " " }).success).toBe(
    false,
  );
  expect(
    CreateQuizSchema.safeParse({ ...quiz, title: "x".repeat(81) }).success,
  ).toBe(false);
  for (const length of [0, 1, 30, 31]) {
    expect(
      CreateQuizSchema.safeParse({
        ...quiz,
        questions: Array(length).fill(question),
      }).success,
    ).toBe(length >= 1 && length <= 30);
  }
});

test("questions require four distinct nonblank answers and a zero-based key", () => {
  for (const invalid of [
    { text: " " },
    { text: "x".repeat(201) },
    { diagram: "x".repeat(33) },
    { choices: ["a", "b", "c"] },
    { choices: ["a", "b", "c", "d", "e"] },
    { choices: ["a", "b", "c", " A "] },
    { choices: ["a", "b", "c", " "] },
    { choices: ["a", "b", "c", "x".repeat(101)] },
    { correctIndex: -1 },
    { correctIndex: 4 },
  ]) {
    expect(
      CreateQuestionSchema.safeParse({ ...question, ...invalid }).success,
    ).toBe(false);
  }
});

test("stored questions include the key while player payloads strip it", () => {
  const row = QuizQuestionSchema.parse({
    ...question,
    diagram: "queue",
    id: questionId,
    quizId,
    position: 1,
  });
  expect(row.correctIndex).toBe(1);
  expect(PlayerQuestionSchema.parse(row)).not.toHaveProperty("correctIndex");
  expect(QuizQuestionSchema.safeParse({ ...row, position: 0 }).success).toBe(
    false,
  );
  expect(QuizQuestionSchema.safeParse({ ...row, position: 31 }).success).toBe(
    false,
  );
  const quiz = QuizSchema.parse({
    id: quizId,
    hostId: crypto.randomUUID(),
    title: "Quiz",
    createdAt: start.toISOString(),
  });
  expect(quiz.createdAt).toEqual(start);
});

test("room requests allow the server to assign a code and retain the database limits", () => {
  expect(CreateRoomRequestSchema.parse({ quizId })).toEqual({
    quizId,
    secondsPerQuestion: 30,
    maxPlayers: 50,
  });
  expect(CreateRoomRequestSchema.parse({ quizId, code: " ab12 " }).code).toBe(
    "AB12",
  );
  expect(CreateRoomRequestSchema.safeParse({ quizId, code: "" }).success).toBe(
    false,
  );
  expect(
    CreateRoomRequestSchema.safeParse({ quizId, maxPlayers: 101 }).success,
  ).toBe(false);
  expect(
    CreateRoomRequestSchema.safeParse({ quizId, status: "live" }).success,
  ).toBe(false);
  expect(CreateRoomSchema.safeParse({ quizId }).success).toBe(false);
});

test("room creation matches PostgreSQL defaults and smallint limits", () => {
  const create = { quizId, code: " 8f3k " };
  expect(CreateRoomSchema.parse(create)).toEqual({
    quizId,
    code: "8F3K",
    secondsPerQuestion: 30,
    maxPlayers: 50,
  });
  for (const invalid of [
    { secondsPerQuestion: 0 },
    { secondsPerQuestion: 32768 },
    { maxPlayers: 0 },
    { maxPlayers: 101 },
    { maxPlayers: 2.5 },
    { status: "live" },
  ]) {
    expect(CreateRoomSchema.safeParse({ ...create, ...invalid }).success).toBe(
      false,
    );
  }
});

test("QR or code joins allow anonymous players and reject client-supplied identities", () => {
  expect(JoinRoomSchema.parse({ roomId })).toEqual({ roomId });
  expect(JoinRoomSchema.parse({ code: "8f3k", displayName: "  Sam " })).toEqual(
    { code: "8F3K", displayName: "Sam" },
  );
  expect(
    JoinRoomSchema.parse({ roomId, displayName: "  " }).displayName,
  ).toBeUndefined();
  for (const input of [
    {},
    { roomId: "bad" },
    { code: "abcd1" },
    { code: "8-3K" },
    { roomId, code: "8F3K" },
    { roomId, participantId },
    { code: "8F3K", previousParticipantId: participantId },
    { roomId, displayName: "x".repeat(29) },
  ]) {
    expect(JoinRoomSchema.safeParse(input).success).toBe(false);
  }
});

test("room lifecycle and participant timestamps respect time order", () => {
  const room = {
    id: roomId,
    quizId,
    code: "8F3K",
    secondsPerQuestion: 30,
    maxPlayers: 50,
    createdAt: start,
  };
  for (const [status, startedAt, endedAt, valid] of [
    ["waiting", null, null, true],
    ["waiting", start, null, false],
    ["live", start, null, true],
    ["live", null, null, false],
    ["finished", start, deadline, true],
    ["finished", deadline, start, false],
    ["cancelled", null, deadline, true],
    ["cancelled", start, deadline, true],
    ["cancelled", null, null, false],
    ["live", new Date(0), null, false],
  ] as const) {
    expect(
      QuizRoomSchema.safeParse({ ...room, status, startedAt, endedAt }).success,
    ).toBe(valid);
  }
  const player = {
    id: participantId,
    roomId,
    quizId,
    joinedAt: start,
    displayName: null,
    finishedAt: null,
  };
  expect(RoomParticipantSchema.safeParse(player).success).toBe(true);
  expect(
    RoomParticipantSchema.safeParse({ ...player, finishedAt: new Date(0) })
      .success,
  ).toBe(false);
});

test("an answer request cannot spoof a player, score or time, or turn a missing choice into zero", () => {
  const answer = { questionId, selectedIndex: 0 };
  expect(SubmitAnswerSchema.parse(answer)).toEqual(answer);
  for (const selectedIndex of [undefined, null, "", "0", false, -1, 0.5, 4]) {
    expect(
      SubmitAnswerSchema.safeParse({ questionId, selectedIndex }).success,
    ).toBe(false);
  }
  for (const extra of [
    { participantId },
    { score: 1000 },
    { completedAt: start },
    { correctIndex: 0 },
  ]) {
    expect(SubmitAnswerSchema.safeParse({ ...answer, ...extra }).success).toBe(
      false,
    );
  }
});

test("an open attempt can become a submission before the deadline or a timeout at the deadline", () => {
  const attempt = {
    participantId,
    questionId,
    quizId,
    startedAt: start,
    deadlineAt: deadline,
  };
  for (const [selectedIndex, completedAt, valid] of [
    [null, null, true],
    [0, null, false],
    [0, start, true],
    [3, new Date(+deadline - 1), true],
    [1, new Date(0), false],
    [2, deadline, false],
    [null, start, false],
    [null, deadline, true],
  ] as const) {
    expect(
      ParticipantAnswerSchema.safeParse({
        ...attempt,
        selectedIndex,
        completedAt,
      }).success,
    ).toBe(valid);
  }
  expect(
    ParticipantAnswerSchema.safeParse({
      ...attempt,
      deadlineAt: start,
      selectedIndex: null,
      completedAt: null,
    }).success,
  ).toBe(false);
});

test("leaderboard allows ties and verifies the calculated score", () => {
  const entry = {
    roomId,
    participantId,
    displayName: null,
    rank: 1,
    completedCount: 2,
    correctCount: 1,
    score: 1000,
  };
  expect(
    LeaderboardSchema.parse([
      entry,
      { ...entry, participantId: crypto.randomUUID() },
    ]),
  ).toHaveLength(2);
  for (const invalid of [{ rank: 0 }, { score: 999 }, { completedCount: 0 }]) {
    expect(
      LeaderboardSchema.safeParse([{ ...entry, ...invalid }]).success,
    ).toBe(false);
  }
});
