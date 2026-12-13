import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  PlayResponseSchema,
  SubmitAnswerSchema,
  type LeaderboardEntry,
  type LiveSnapshot,
  type PlayResponse,
  type QuizQuestion,
} from "@repo/zod";
import type { Route } from "./+types/player";
import { Book, Icon } from "~/components/icons";
import { QuestionArt, Scene } from "~/components/illustrations";
import { useFeedback } from "~/components/feedback";
import {
  api,
  ApiError,
  getSnapshot,
  guestLabel,
  join,
  message,
  type LiveRoom,
} from "~/live/api";
import {
  Connection,
  LoadingRoom,
  RoomError,
  Standings,
} from "~/live/standings";
import { useLiveRoom } from "~/live/use-live-room";
import type { Diagram } from "~/quiz/model";

export const HydrateFallback = LoadingRoom;

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  const roomId = params.roomId;
  try {
    let playerId: string;
    try {
      const { participant } = await join({ roomId });
      playerId = participant.id;
    } catch (err) {
      // A finished room no longer admits players. Existing members can reopen their results.
      if (!(err instanceof ApiError) || err.code !== "room_unavailable")
        throw err;
      const result = await api<{ me: LeaderboardEntry | null }>(
        "/rooms/" + roomId + "/results",
      ).catch(() => null);
      if (!result?.me) throw err;
      playerId = result.me.participantId;
    }
    const [room, snapshot] = await Promise.all([
      api<LiveRoom>("/rooms/" + roomId),
      getSnapshot(roomId),
    ]);
    return { room, snapshot, playerId };
  } catch (err) {
    return { error: message(err) };
  }
}

type OpenQuestion = Extract<PlayResponse, { state: "question" }>;

function Countdown({
  deadline,
  expire,
}: {
  deadline: number;
  expire: () => void;
}) {
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.ceil((deadline - Date.now()) / 1000)),
  );
  useEffect(() => {
    function tick() {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) {
        clearInterval(timer);
        expire();
      }
    }
    const timer = setInterval(tick, 200);
    tick();
    return () => clearInterval(timer);
  }, [deadline, expire]);
  return (
    <div className={"timer" + (seconds <= 5 ? " urgent" : "")} role="timer">
      <Icon name="timer" size={21} />
      {seconds}s
    </div>
  );
}

function Question({
  current,
  deadline,
  total,
  busy,
  submit,
  expire,
  error,
}: {
  current: OpenQuestion;
  deadline: number;
  total: number;
  busy: boolean;
  submit: (index: number) => void;
  expire: () => void;
  error: string;
}) {
  const { question } = current;
  const [choice, setChoice] = useState<number | null>(null);
  const { play } = useFeedback();
  return (
    <main className="play-area mobile-play">
      <div className="live-question-number">
        Question {question.position} of {total}
      </div>
      <Countdown deadline={deadline} expire={expire} />
      <QuestionArt diagram={question.diagram as Diagram} />
      <div className="prompt">
        <Book />
        <h1 id="prompt">{question.text}</h1>
      </div>
      <form
        className="answer-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (choice !== null) submit(choice);
        }}
      >
        <fieldset aria-labelledby="prompt" className="choices" disabled={busy}>
          {question.choices.map((text, index) => (
            <label className="choice" key={index}>
              <input
                type="radio"
                name="choice"
                required
                checked={choice === index}
                onChange={() => {
                  setChoice(index);
                  play();
                }}
              />
              <span>{text}</span>
            </label>
          ))}
        </fieldset>
        {error && (
          <p role="alert" className="error">
            {error}{" "}
            <button type="button" className="text-link" onClick={expire}>
              Resume
            </button>
          </p>
        )}
        <button
          type="submit"
          className="primary submit"
          disabled={busy || choice === null}
        >
          {busy ? "Saving…" : "Submit"}
        </button>
      </form>
    </main>
  );
}

function Attempt({ room }: { room: LiveRoom }) {
  const [current, setCurrent] = useState<PlayResponse>();
  const [deadline, setDeadline] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const advance = useCallback(
    async (answer?: { questionId: string; selectedIndex: number }) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setBusy(true);
      setError("");
      const root = "/rooms/" + room.id;
      try {
        let result: unknown;
        try {
          result = answer
            ? await api(root + "/answers", SubmitAnswerSchema.parse(answer))
            : await api(root + "/play", {});
        } catch (err) {
          if (!(err instanceof ApiError) || err.code !== "stale_question")
            throw err;
          result = await api(root + "/play", {});
        }
        const next = PlayResponseSchema.parse(result);
        if (next.state === "question") {
          setDeadline(
            Date.now() +
              Date.parse(next.deadlineAt) -
              Date.parse(next.serverTime),
          );
        }
        setCurrent(next);
      } catch (err) {
        setError(message(err));
      } finally {
        setBusy(false);
        inFlight.current = false;
      }
    },
    [room.id],
  );

  const resume = useCallback(() => {
    void advance();
  }, [advance]);
  useEffect(() => {
    resume();
  }, [resume]);
  if (!current) return error ? <RoomError error={error} /> : <LoadingRoom />;
  if (current.state === "completed")
    return (
      <main className="center-page live-wait">
        <Scene kind="waiting" />
        <h1>All done!</h1>
        <p className="subtitle">
          Your answers are saved. Results will appear when the host finishes the
          quiz.
        </p>
      </main>
    );
  return (
    <Question
      key={current.question.id}
      current={current}
      deadline={deadline}
      total={room.questionCount}
      busy={busy}
      error={error}
      expire={resume}
      submit={(selectedIndex) =>
        void advance({ questionId: current.question.id, selectedIndex })
      }
    />
  );
}

function Review({ roomId }: { roomId: string }) {
  const [items, setItems] =
    useState<(QuizQuestion & { selectedIndex: number | null })[]>();
  const [error, setError] = useState("");
  return (
    <section className="live-review">
      {items ? (
        items.map((q) => (
          <article key={q.id}>
            <strong>
              {q.position}. {q.text}
            </strong>
            <p>
              Your answer ·{" "}
              {q.selectedIndex === null
                ? "No answer"
                : q.choices[q.selectedIndex]}
            </p>
            <p>Correct answer · {q.choices[q.correctIndex]}</p>
          </article>
        ))
      ) : (
        <button
          className="secondary"
          onClick={async () => {
            try {
              setItems(await api("/rooms/" + roomId + "/review"));
              setError("");
            } catch (err) {
              setError(message(err));
            }
          }}
        >
          Review answers
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function PlayerRoom({
  room,
  initial,
  playerId,
}: {
  room: LiveRoom;
  initial: LiveSnapshot;
  playerId: string;
}) {
  const { snapshot, connected } = useLiveRoom(initial);
  const { status, leaderboard } = snapshot;
  const me = leaderboard.find((p) => p.participantId === playerId);
  const label = me?.displayName || guestLabel(playerId);
  const ranked =
    status === "finished" ||
    leaderboard.some((player) => player.completedCount > 0);
  return (
    <>
      <title>{room.title + " · Live Quiz"}</title>
      <header className="topbar player-bar">
        <Book />
        <div className="guest-id">
          <b>{label}</b>
          <span>
            {me?.score.toLocaleString("en-US") ?? 0} pts
            {me && ranked ? " · Rank " + me.rank : ""}
          </span>
        </div>
        <Connection status={status} connected={connected} />
      </header>
      {status === "waiting" && (
        <main className="center-page live-wait">
          <Scene kind="lobby" />
          <h1>You’re in!</h1>
          <p className="subtitle">
            {room.title} · {room.questionCount}{" "}
            {room.questionCount === 1 ? "question" : "questions"}
          </p>
          <div className="live-wait-note">Waiting for the host to start…</div>
        </main>
      )}
      {status === "live" && <Attempt room={room} />}
      {status === "cancelled" && (
        <main className="center-page">
          <h1>Quiz cancelled</h1>
          <Link className="primary" to="/join">
            Join another quiz
          </Link>
        </main>
      )}
      {status === "finished" && (
        <main className="live-results">
          <Scene kind="trophy" />
          <h1>
            Rank {me?.rank} · {me?.score.toLocaleString("en-US")} pts
          </h1>
          <p className="subtitle">
            {me?.correctCount} of {room.questionCount} correct
          </p>
          <Standings
            status={status}
            rows={leaderboard}
            total={room.questionCount}
            me={playerId}
          />
          <Review roomId={room.id} />
          <Link className="text-link" to="/join">
            Join another quiz
          </Link>
        </main>
      )}
    </>
  );
}

export default function Player({ loaderData }: Route.ComponentProps) {
  if (!loaderData.room) return <RoomError error={loaderData.error} />;
  return (
    <PlayerRoom
      key={loaderData.room.id}
      room={loaderData.room}
      initial={loaderData.snapshot}
      playerId={loaderData.playerId}
    />
  );
}
