import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { check, foreignKey, index, integer, pgEnum, pgTable, pgView, primaryKey, smallint, timestamp, unique, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true });

export const roomStatus = pgEnum("room_status", ["waiting", "live", "finished", "cancelled"]);

// A quiz can be hosted multiple times. Create a new quiz for edited content
// once a room has opened so previous attempts keep their original answer key.
export const quizzes = pgTable(
  "quizzes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    hostId: uuid("host_id")
      .notNull()
      .$defaultFn(() => randomUUID()),
    title: varchar("title", { length: 80 }).notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [index("quizzes_by_host").on(t.hostId, t.createdAt), check("quiz_title_not_blank", sql`btrim(${t.title}) <> ''`)],
);

// Match the editor's ordered list of four choices and zero-based answer index.
export type Choices = [string, string, string, string];
export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    text: varchar("text", { length: 200 }).notNull(),
    diagram: varchar("diagram", { length: 32 }).notNull().default("custom"),
    // Drizzle applies $type to each array element. The four_choices check enforces the tuple length.
    choices: varchar("choices", { length: 100 }).array().notNull(),
    correctIndex: smallint("correct_index").notNull(),
  },
  (t) => [
    unique("question_order").on(t.quizId, t.position),
    unique("question_in_quiz").on(t.quizId, t.id),
    check("question_position_range", sql`${t.position} between 1 and 30`),
    check("question_not_blank", sql`btrim(${t.text}) <> ''`),
    check(
      "four_choices",
      sql`
      cardinality(${t.choices}) = 4 and array_ndims(${t.choices}) = 1
      and array_lower(${t.choices}, 1) = 1
      and coalesce(btrim(${t.choices}[1]), '') <> ''
      and coalesce(btrim(${t.choices}[2]), '') <> ''
      and coalesce(btrim(${t.choices}[3]), '') <> ''
      and coalesce(btrim(${t.choices}[4]), '') <> ''
    `,
    ),
    check("correct_index_range", sql`${t.correctIndex} between 0 and 3`),
  ],
);

export const quizRooms = pgTable(
  "quiz_rooms",
  {
    // Encode this stable room UUID in the QR link. Short codes can be reused.
    id: uuid("id").primaryKey().defaultRandom(),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "restrict" }),
    code: varchar("code", { length: 4 }).notNull(),
    status: roomStatus("status").notNull().default("waiting"),
    secondsPerQuestion: smallint("seconds_per_question").notNull().default(30),
    maxPlayers: smallint("max_players").notNull().default(50),
    createdAt: time("created_at").notNull().defaultNow(),
    startedAt: time("started_at"),
    endedAt: time("ended_at"),
  },
  (t) => [
    unique("room_quiz").on(t.id, t.quizId),
    index("rooms_by_quiz").on(t.quizId),
    uniqueIndex("active_room_code")
      .on(t.code)
      .where(sql`${t.status} in ('waiting', 'live')`),
    check("room_code_format", sql`${t.code} ~ '^[A-Z0-9]{4}$'`),
    check("room_timer_positive", sql`${t.secondsPerQuestion} > 0`),
    check("room_player_limit", sql`${t.maxPlayers} between 1 and 100`),
    check(
      "room_lifecycle",
      sql`
      (${t.status} = 'waiting' and ${t.startedAt} is null and ${t.endedAt} is null)
      or (${t.status} = 'live' and ${t.startedAt} is not null and ${t.endedAt} is null)
      or (${t.status} = 'finished' and ${t.startedAt} is not null and ${t.endedAt} is not null)
      or (${t.status} = 'cancelled' and ${t.endedAt} is not null)
    `,
    ),
    check(
      "room_time_order",
      sql`
      (${t.startedAt} is null or ${t.startedAt} >= ${t.createdAt})
      and (${t.endedAt} is null or ${t.endedAt} >= coalesce(${t.startedAt}, ${t.createdAt}))
    `,
    ),
  ],
);

export const roomParticipants = pgTable(
  "room_participants",
  {
    // Drizzle calls randomUUID on the application server for each new join.
    id: uuid("id")
      .primaryKey()
      .$defaultFn(() => randomUUID()),
    roomId: uuid("room_id").notNull(),
    quizId: uuid("quiz_id").notNull(),
    displayName: varchar("display_name", { length: 28 }),
    joinedAt: time("joined_at").notNull().defaultNow(),
    finishedAt: time("finished_at"),
  },
  (t) => [
    foreignKey({
      name: "participant_room_quiz",
      columns: [t.roomId, t.quizId],
      foreignColumns: [quizRooms.id, quizRooms.quizId],
    }).onDelete("cascade"),
    unique("participant_in_quiz").on(t.quizId, t.id),
    index("participants_by_room").on(t.roomId, t.joinedAt),
    check("participant_time_order", sql`${t.finishedAt} >= ${t.joinedAt}`),
  ],
);

// Open one row when a player receives a question, then complete that same row.
// Each player's deadline is independent of everyone else's progress.
export const participantAnswers = pgTable(
  "participant_answers",
  {
    participantId: uuid("participant_id").notNull(),
    quizId: uuid("quiz_id").notNull(),
    questionId: uuid("question_id").notNull(),
    startedAt: time("started_at").notNull().defaultNow(),
    deadlineAt: time("deadline_at").notNull(),
    selectedIndex: smallint("selected_index"),
    completedAt: time("completed_at"),
  },
  (t) => [
    primaryKey({ columns: [t.participantId, t.questionId] }),
    // Both references must agree on the quiz, even with concurrent rooms.
    foreignKey({
      name: "answer_participant_quiz",
      columns: [t.quizId, t.participantId],
      foreignColumns: [roomParticipants.quizId, roomParticipants.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "answer_question_quiz",
      columns: [t.quizId, t.questionId],
      foreignColumns: [quizQuestions.quizId, quizQuestions.id],
    }).onDelete("restrict"),
    index("answers_by_question").on(t.questionId),
    uniqueIndex("one_open_question_per_player")
      .on(t.participantId)
      .where(sql`${t.completedAt} is null`),
    check("answer_deadline_order", sql`${t.deadlineAt} > ${t.startedAt}`),
    check("selected_index_range", sql`${t.selectedIndex} between 0 and 3`),
    check(
      "answer_state",
      sql`
      (${t.completedAt} is null and ${t.selectedIndex} is null)
      or (${t.completedAt} is not null and ${t.selectedIndex} is not null
        and ${t.completedAt} >= ${t.startedAt} and ${t.completedAt} < ${t.deadlineAt})
      or (${t.completedAt} is not null and ${t.selectedIndex} is null
        and ${t.completedAt} >= ${t.deadlineAt})
    `,
    ),
  ],
);

// Include players with zero submissions. Equal scores share a rank within the room.
export const quizLeaderboard = pgView("quiz_leaderboard", {
  roomId: uuid("room_id").notNull(),
  participantId: uuid("participant_id").notNull(),
  displayName: varchar("display_name", { length: 28 }),
  completedCount: integer("completed_count").notNull(),
  correctCount: integer("correct_count").notNull(),
  score: integer("score").notNull(),
  rank: integer("rank").notNull(),
}).as(sql`
  select totals.*, correct_count * 1000 as score,
    (rank() over (partition by room_id order by correct_count desc))::integer as rank
  from (
    select p.room_id, p.id as participant_id, p.display_name,
      count(a.completed_at)::integer as completed_count,
      (count(*) filter (where a.selected_index = q.correct_index))::integer as correct_count
    from ${roomParticipants} p
    left join ${participantAnswers} a on a.participant_id = p.id
    left join ${quizQuestions} q on q.id = a.question_id
    group by p.id
  ) totals
`);

export type Quiz = typeof quizzes.$inferSelect;
export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type QuizRoom = typeof quizRooms.$inferSelect;
export type RoomParticipant = typeof roomParticipants.$inferSelect;
export type ParticipantAnswer = typeof participantAnswers.$inferSelect;
