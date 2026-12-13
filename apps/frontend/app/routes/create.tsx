import {
  CreateQuizSchema,
  CreateRoomRequestSchema,
  EditorQuestionSchema,
  MAX_QUESTIONS,
  QuizTitleSchema,
  RoomSettingsSchema,
  type Quiz,
  type RoomSettingsInput,
} from "@repo/zod";
import { useState } from "react";
import { Form, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/create";
import { api, ApiError, message } from "~/live/api";
import { Header } from "~/components/header";
import { Scene } from "~/components/illustrations";
import { Dialog } from "~/components/dialog";
import { Icon } from "~/components/icons";
import { exampleRoom, freshRound, starter, type Question } from "~/quiz/model";
import {
  beginQuestion,
  findRoom,
  generateCode,
  saveRoom,
  saveRound,
} from "~/quiz/storage";

const times = [15, 30, 45, 60];
const questionsSchema = EditorQuestionSchema.array().min(1).max(MAX_QUESTIONS);

function validateQuestions(questions: Question[]) {
  return questions.findIndex(
    (question) => !EditorQuestionSchema.safeParse(question).success,
  );
}

export function clientLoader() {
  return { code: generateCode() };
}

async function openRoom(
  quizId: string,
  settings: RoomSettingsInput,
  immediate: boolean,
) {
  const input = CreateRoomRequestSchema.safeParse({ ...settings, quizId });
  if (!input.success) return { error: "Choose a saved quiz to host." };
  try {
    const hosted = await api<{ id: string }>("/rooms", input.data);
    if (immediate) {
      try {
        await api("/rooms/" + hosted.id + "/start", {});
      } catch {
        return redirect("/board/" + hosted.id + "?startFailed=1");
      }
    }
    return redirect("/board/" + hosted.id);
  } catch (error) {
    return { error: message(error) };
  }
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const data = await request.formData();
  const settings = RoomSettingsSchema.safeParse({
    code: data.get("code"),
    maxPlayers: Number(data.get("capacity")),
    secondsPerQuestion: Number(data.get("seconds")),
  });
  if (!settings.success || !times.includes(settings.data.secondsPerQuestion))
    return {
      error:
        "Check the room code, choose a time and set the player limit between 1 and 100.",
    };

  const savedId = data.get("quizId");
  if (typeof savedId === "string")
    return openRoom(savedId, settings.data, data.has("immediate"));

  const title = QuizTitleSchema.safeParse(data.get("title"));
  if (!title.success)
    return { error: "Enter a quiz title of up to 80 characters." };
  let rawQuestions: unknown;
  try {
    rawQuestions = JSON.parse(String(data.get("questions")));
  } catch {
    return { error: "Finish editing your questions first." };
  }
  const questions = questionsSchema.safeParse(rawQuestions);
  if (!questions.success)
    return { error: "Finish editing your questions first." };

  const room = {
    title: title.data,
    code: settings.data.code,
    capacity: settings.data.maxPlayers,
    seconds: settings.data.secondsPerQuestion,
    questions: questions.data,
  };
  if (data.get("intent") !== "preview") {
    try {
      const quiz = await api<{ id: string }>(
        "/quizzes",
        CreateQuizSchema.parse({
          title: room.title,
          questions: room.questions.map(({ correct, ...question }) => ({
            ...question,
            correctIndex: correct,
          })),
        }),
      );
      return openRoom(quiz.id, settings.data, data.has("immediate"));
    } catch (error) {
      return { error: message(error) };
    }
  }
  if (findRoom(room.code))
    return { error: "This room code is taken. Generate a new one." };
  saveRoom(room);
  const round = freshRound(room, "You", true);
  if (data.has("immediate")) {
    beginQuestion(round);
    return redirect("/quiz");
  }
  saveRound(round);
  return redirect("/lobby");
}

type SavedQuiz = Pick<Quiz, "id" | "title"> & { createdAt: string };

function SavedQuizzes({ select }: { select: (quiz: SavedQuiz) => void }) {
  const [quizzes, setQuizzes] = useState<SavedQuiz[]>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function load() {
    setLoading(true);
    setError("");
    try {
      setQuizzes(await api<SavedQuiz[]>("/quizzes"));
    } catch (err) {
      if (err instanceof ApiError && err.code === "session_required")
        setQuizzes([]);
      else setError(message(err));
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="text-link"
        disabled={loading}
        onClick={load}
      >
        {loading ? "Loading quizzes…" : "Use a saved quiz"}
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {quizzes && (
        <Dialog title="Saved quizzes" close={() => setQuizzes(undefined)}>
          {quizzes.length === 0 && (
            <p>
              There are no saved quizzes in this browser. Create a live room to
              save your first quiz.
            </p>
          )}
          {quizzes.map((quiz) => (
            <button
              key={quiz.id}
              type="button"
              className="saved-quiz"
              onClick={() => {
                select(quiz);
                setQuizzes(undefined);
              }}
            >
              <span>
                <strong>{quiz.title}</strong>
                <small>{new Date(quiz.createdAt).toLocaleString()}</small>
              </span>
              <Icon name="arrow" size={20} />
            </button>
          ))}
        </Dialog>
      )}
    </>
  );
}

function Stepper({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="stepper">
      <button
        type="button"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label={"Decrease " + label}
      >
        <Icon name="minus" size={19} />
      </button>
      <input
        aria-label={label}
        type="number"
        inputMode="numeric"
        min="1"
        max={max}
        value={value || ""}
        onChange={(event) =>
          onChange(
            Math.min(max, Math.max(0, Math.floor(Number(event.target.value)))),
          )
        }
        onBlur={() => {
          if (!value) onChange(1);
        }}
      />
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={"Increase " + label}
      >
        <Icon name="plus" size={19} />
      </button>
    </div>
  );
}

function questionAt(questions: Question[], index: number): Question {
  return (
    questions[index] ?? {
      text: "",
      choices: ["", "", "", ""],
      correct: -1,
      diagram: "custom",
    }
  );
}

function QuestionEditor({
  items,
  initial,
  save,
  close,
}: {
  items: Question[];
  initial: number;
  save: (questions: Question[]) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState(items);
  const [index, setIndex] = useState(initial);
  const [error, setError] = useState(false);
  const current = draft[index];

  function edit(changes: Partial<Question>) {
    setError(false);
    setDraft(
      draft.map((question, i) =>
        i === index ? { ...question, ...changes } : question,
      ),
    );
  }

  function finish() {
    const invalid = validateQuestions(draft);
    if (invalid !== -1) {
      setIndex(invalid);
      setError(true);
      return;
    }
    save(draft);
  }

  return (
    <Dialog title="Edit questions" close={close}>
      <nav className="question-tabs" aria-label="Choose question">
        {draft.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-current={index === i ? "step" : undefined}
            onClick={() => {
              setIndex(i);
              setError(false);
            }}
          >
            {i + 1}
          </button>
        ))}
      </nav>
      <label>
        Question {index + 1}
        <textarea
          rows={2}
          value={current.text}
          maxLength={200}
          placeholder="Type your question"
          onChange={(e) => edit({ text: e.target.value, diagram: "custom" })}
        />
      </label>
      <fieldset className="grid gap-2">
        <legend className="mb-2">Mark the correct answer</legend>
        {current.choices.map((choice, i) => (
          <div key={i} className="editor-choice">
            <input
              type="radio"
              name="correct"
              aria-label={"Mark answer " + (i + 1) + " correct"}
              checked={current.correct === i}
              onChange={() => edit({ correct: i })}
            />
            <input
              aria-label={"Answer " + (i + 1)}
              placeholder={"Answer " + (i + 1)}
              value={choice}
              maxLength={100}
              onChange={(e) => {
                const choices: Question["choices"] = [...current.choices];
                choices[i] = e.target.value;
                edit({ choices });
              }}
            />
          </div>
        ))}
      </fieldset>
      {error && (
        <p className="error" role="alert">
          Enter a question and four different answers, then mark the correct
          one.
        </p>
      )}
      <div className="editor-actions">
        <button
          type="button"
          className="secondary"
          disabled={!index}
          onClick={() => setIndex(index - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="secondary"
          disabled={index === draft.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next
        </button>
        <button type="button" className="primary" onClick={finish}>
          Save changes
        </button>
      </div>
    </Dialog>
  );
}

export default function Create({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const [saved, setSaved] = useState<SavedQuiz>();
  const [title, setTitle] = useState(exampleRoom.title);
  const [items, setItems] = useState(starter);
  const [count, setCount] = useState(starter.length);
  const [seconds, setSeconds] = useState(30);
  const [capacity, setCapacity] = useState(50);
  const [immediate, setImmediate] = useState(false);
  const [code, setCode] = useState(loaderData.code);
  const [editing, setEditing] = useState<number | null>(null);
  const busy = useNavigation().state !== "idle";
  const questions = Array.from({ length: count }, (_, i) =>
    questionAt(items, i),
  );
  const invalid = validateQuestions(questions);

  return (
    <>
      <title>Create a live quiz · Live Quiz</title>
      <Header back="/join" />
      <main className="center-page create-page">
        <Scene kind="create" />
        <h1>Create a live quiz</h1>
        <SavedQuizzes select={setSaved} />
        <Form
          className="panel create-form"
          method="post"
          onSubmit={(event) => {
            if (!saved && invalid !== -1) {
              event.preventDefault();
              setEditing(invalid);
            }
          }}
        >
          {saved ? (
            <div className="setting">
              <input type="hidden" name="quizId" value={saved.id} />
              <div>
                <strong>{saved.title}</strong>
                <small>Saved quiz</small>
              </div>
              <button
                type="button"
                className="text-link shrink-0"
                onClick={() => setSaved(undefined)}
              >
                New quiz
              </button>
            </div>
          ) : (
            <>
              <label className="setting title-setting">
                Quiz title
                <input
                  type="text"
                  name="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={80}
                  placeholder="Name your quiz"
                  required
                />
              </label>
              <div className="setting">
                <div>
                  Questions
                  <button
                    type="button"
                    className="edit-link"
                    onClick={() => setEditing(Math.max(0, invalid))}
                  >
                    <Icon name="edit" size={15} />
                    {invalid >= 0 ? "Finish questions" : "Edit questions"}
                  </button>
                </div>
                <Stepper
                  label="questions"
                  value={count}
                  max={MAX_QUESTIONS}
                  onChange={setCount}
                />
                <input
                  type="hidden"
                  name="questions"
                  value={JSON.stringify(questions)}
                />
              </div>
            </>
          )}
          <div className="setting timer-setting">
            <span>Timer per question</span>
            <div className="segments">
              {times.map((t) => (
                <label key={t}>
                  <input
                    type="radio"
                    name="seconds"
                    value={t}
                    checked={seconds === t}
                    onChange={() => setSeconds(t)}
                  />
                  {t}s
                </label>
              ))}
            </div>
          </div>
          <div className="setting">
            Room code
            <input type="hidden" name="code" value={code} />
            <button
              type="button"
              aria-label={"Generate new room code. Current code " + code}
              className="code-button"
              onClick={() => setCode(generateCode())}
            >
              {code}
              <Icon name="refresh" size={19} />
            </button>
          </div>
          <div className="setting">
            Max players
            <Stepper
              label="max players"
              max={100}
              value={capacity}
              onChange={setCapacity}
            />
            <input type="hidden" name="capacity" value={capacity} />
          </div>
          <label className="setting">
            <span>
              Go live immediately<small>Skip the waiting lobby</small>
            </span>
            <input
              type="checkbox"
              className="switch"
              name="immediate"
              checked={immediate}
              onChange={(event) => setImmediate(event.target.checked)}
            />
          </label>
          {actionData?.error && (
            <p className="error" role="alert">
              {actionData.error}
            </p>
          )}
          <button
            className="primary w-full"
            disabled={busy || (!saved && !count) || !capacity}
          >
            {busy
              ? "Creating…"
              : immediate
                ? "Create and start quiz"
                : "Create live room"}
            <Icon name="arrow" size={21} />
          </button>
          {!saved && (
            <button
              className="text-link"
              name="intent"
              value="preview"
              disabled={busy || !count || !capacity}
            >
              Preview on this device
            </button>
          )}
        </Form>
        {editing !== null && (
          <QuestionEditor
            initial={editing}
            items={questions}
            save={(edited) => {
              setItems([...edited, ...items.slice(count)]);
              setEditing(null);
            }}
            close={() => setEditing(null)}
          />
        )}
      </main>
    </>
  );
}
