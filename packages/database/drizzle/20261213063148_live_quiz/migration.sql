CREATE TYPE "room_status" AS ENUM('waiting', 'live', 'finished', 'cancelled');--> statement-breakpoint
CREATE TABLE "participant_answers" (
	"participant_id" uuid,
	"quiz_id" uuid NOT NULL,
	"question_id" uuid,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deadline_at" timestamp with time zone NOT NULL,
	"selected_index" smallint,
	"completed_at" timestamp with time zone,
	CONSTRAINT "participant_answers_pkey" PRIMARY KEY("participant_id","question_id"),
	CONSTRAINT "answer_deadline_order" CHECK ("deadline_at" > "started_at"),
	CONSTRAINT "selected_index_range" CHECK ("selected_index" between 0 and 3),
	CONSTRAINT "answer_state" CHECK (
      ("completed_at" is null and "selected_index" is null)
      or ("completed_at" is not null and "selected_index" is not null
        and "completed_at" >= "started_at" and "completed_at" < "deadline_at")
      or ("completed_at" is not null and "selected_index" is null
        and "completed_at" >= "deadline_at")
    )
);
--> statement-breakpoint
CREATE TABLE "quiz_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"quiz_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"text" varchar(200) NOT NULL,
	"diagram" varchar(32) DEFAULT 'custom' NOT NULL,
	"choices" varchar(100)[] NOT NULL,
	"correct_index" smallint NOT NULL,
	CONSTRAINT "question_order" UNIQUE("quiz_id","position"),
	CONSTRAINT "question_in_quiz" UNIQUE("quiz_id","id"),
	CONSTRAINT "question_position_range" CHECK ("position" between 1 and 30),
	CONSTRAINT "question_not_blank" CHECK (btrim("text") <> ''),
	CONSTRAINT "four_choices" CHECK (
      cardinality("choices") = 4 and array_ndims("choices") = 1
      and array_lower("choices", 1) = 1
      and coalesce(btrim("choices"[1]), '') <> ''
      and coalesce(btrim("choices"[2]), '') <> ''
      and coalesce(btrim("choices"[3]), '') <> ''
      and coalesce(btrim("choices"[4]), '') <> ''
    ),
	CONSTRAINT "correct_index_range" CHECK ("correct_index" between 0 and 3)
);
--> statement-breakpoint
CREATE TABLE "quiz_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"quiz_id" uuid NOT NULL,
	"code" varchar(4) NOT NULL,
	"status" "room_status" DEFAULT 'waiting'::"room_status" NOT NULL,
	"seconds_per_question" smallint DEFAULT 30 NOT NULL,
	"max_players" smallint DEFAULT 50 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	CONSTRAINT "room_quiz" UNIQUE("id","quiz_id"),
	CONSTRAINT "room_code_format" CHECK ("code" ~ '^[A-Z0-9]{4}$'),
	CONSTRAINT "room_timer_positive" CHECK ("seconds_per_question" > 0),
	CONSTRAINT "room_player_limit" CHECK ("max_players" between 1 and 100),
	CONSTRAINT "room_lifecycle" CHECK (
      ("status" = 'waiting' and "started_at" is null and "ended_at" is null)
      or ("status" = 'live' and "started_at" is not null and "ended_at" is null)
      or ("status" = 'finished' and "started_at" is not null and "ended_at" is not null)
      or ("status" = 'cancelled' and "ended_at" is not null)
    ),
	CONSTRAINT "room_time_order" CHECK (
      ("started_at" is null or "started_at" >= "created_at")
      and ("ended_at" is null or "ended_at" >= coalesce("started_at", "created_at"))
    )
);
--> statement-breakpoint
CREATE TABLE "quizzes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"host_id" uuid NOT NULL,
	"title" varchar(80) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_title_not_blank" CHECK (btrim("title") <> '')
);
--> statement-breakpoint
CREATE TABLE "room_participants" (
	"id" uuid PRIMARY KEY,
	"room_id" uuid NOT NULL,
	"quiz_id" uuid NOT NULL,
	"display_name" varchar(28),
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "participant_in_quiz" UNIQUE("quiz_id","id"),
	CONSTRAINT "participant_time_order" CHECK ("finished_at" >= "joined_at")
);
--> statement-breakpoint
CREATE INDEX "answers_by_question" ON "participant_answers" ("question_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_open_question_per_player" ON "participant_answers" ("participant_id") WHERE "completed_at" is null;--> statement-breakpoint
CREATE INDEX "rooms_by_quiz" ON "quiz_rooms" ("quiz_id");--> statement-breakpoint
CREATE UNIQUE INDEX "active_room_code" ON "quiz_rooms" ("code") WHERE "status" in ('waiting', 'live');--> statement-breakpoint
CREATE INDEX "quizzes_by_host" ON "quizzes" ("host_id","created_at");--> statement-breakpoint
CREATE INDEX "participants_by_room" ON "room_participants" ("room_id","joined_at");--> statement-breakpoint
ALTER TABLE "participant_answers" ADD CONSTRAINT "answer_participant_quiz" FOREIGN KEY ("quiz_id","participant_id") REFERENCES "room_participants"("quiz_id","id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "participant_answers" ADD CONSTRAINT "answer_question_quiz" FOREIGN KEY ("quiz_id","question_id") REFERENCES "quiz_questions"("quiz_id","id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_quiz_id_quizzes_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quizzes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "quiz_rooms" ADD CONSTRAINT "quiz_rooms_quiz_id_quizzes_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quizzes"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "room_participants" ADD CONSTRAINT "participant_room_quiz" FOREIGN KEY ("room_id","quiz_id") REFERENCES "quiz_rooms"("id","quiz_id") ON DELETE CASCADE;--> statement-breakpoint
CREATE VIEW "quiz_leaderboard" AS (
  select totals.*, correct_count * 1000 as score,
    (rank() over (partition by room_id order by correct_count desc))::integer as rank
  from (
    select p.room_id, p.id as participant_id, p.display_name,
      count(a.completed_at)::integer as completed_count,
      (count(*) filter (where a.selected_index = q.correct_index))::integer as correct_count
    from "room_participants" p
    left join "participant_answers" a on a.participant_id = p.id
    left join "quiz_questions" q on q.id = a.question_id
    group by p.id
  ) totals
);