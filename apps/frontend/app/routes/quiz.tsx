import { useEffect, useRef, useState } from "react";
import {
  Form,
  Navigate,
  redirect,
  useNavigation,
  useSubmit,
} from "react-router";
import type { Route } from "./+types/quiz";
import { useRound } from "./room";
import { Header } from "~/components/header";
import { Icon, QuizLogo } from "~/components/icons";
import { QuestionArt } from "~/components/illustrations";
import { useFeedback } from "~/components/feedback";
import { addAnswer, type Round } from "~/quiz/model";
import { beginQuestion, getRound, saveRound } from "~/quiz/storage";

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const round = getRound();
  const index = round.answers.length;
  if (index >= round.room.questions.length) return redirect("/waiting");
  if (Number(form.get("index")) !== index) return null;
  const choice = form.get("choice");
  if (typeof choice === "string" && !/^[0-3]$/.test(choice)) return null;
  const updated = addAnswer(
    round,
    choice === null ? null : Number(choice),
    Date.now(),
  );
  if (updated.answers.length === round.room.questions.length) {
    saveRound(updated);
    return redirect("/waiting");
  }
  beginQuestion(updated);
  return redirect("/quiz");
}

function secondsLeft(deadline: number) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function Countdown({ deadline, round }: { deadline?: number; round: Round }) {
  const submit = useSubmit();
  const index = round.answers.length;
  const [seconds, setSeconds] = useState(() =>
    deadline ? secondsLeft(deadline) : round.room.seconds,
  );
  const sent = useRef(false);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const left = secondsLeft(deadline);
      setSeconds(left);
      if (left === 0 && !sent.current) {
        sent.current = true;
        void submit(
          { index: String(index) },
          { method: "post", replace: true },
        );
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [deadline, index, submit]);
  return (
    <div
      className={"timer" + (seconds <= 5 ? " urgent" : "")}
      role="timer"
      aria-label={seconds + " seconds left"}
    >
      <Icon name="timer" />
      <span>
        {String(Math.floor(seconds / 60)).padStart(2, "0")}:
        {String(seconds % 60).padStart(2, "0")}
      </span>
    </div>
  );
}

function Question({ round }: { round: Round }) {
  const { play } = useFeedback();
  const busy = useNavigation().state !== "idle";
  const index = round.answers.length;
  const question = round.room.questions[index];
  const [choice, setChoice] = useState<number | null>(round.selection ?? null);
  const [deadline, setDeadline] = useState(round.deadline);

  // Leave the opening example still until the first interaction. Real rounds start immediately.
  function select(selection: number) {
    const updated = { ...round, selection, deadline };
    if (!deadline) setDeadline(beginQuestion(updated).deadline);
    else saveRound(updated);
    setChoice(selection);
    play();
  }

  useEffect(() => {
    if (!round.preview && !round.deadline)
      setDeadline(beginQuestion(round).deadline);
  }, [round]);

  return (
    <>
      <title>{round.room.title + " · Live Quiz"}</title>
      <Header round={round} playing back="/join" />
      <main className="play-area">
        <Countdown deadline={deadline} round={round} />
        <QuestionArt diagram={question.diagram} />
        <div className="prompt">
          <QuizLogo />
          <h1 id="prompt">{question.text}</h1>
        </div>
        <Form method="post" replace className="answer-form">
          <input type="hidden" name="index" value={index} />
          <fieldset
            aria-labelledby="prompt"
            className="choices"
            disabled={busy}
          >
            {question.choices.map((text, i) => (
              <label className="choice" key={i}>
                <input
                  type="radio"
                  name="choice"
                  value={i}
                  required
                  checked={choice === i}
                  onChange={() => select(i)}
                  onClick={() => {
                    if (choice === i) select(i);
                  }}
                />
                <span>{text}</span>
              </label>
            ))}
          </fieldset>
          <button className="primary submit" disabled={busy || choice === null}>
            {busy ? "Submitting…" : "Submit"}
          </button>
        </Form>
      </main>
    </>
  );
}

export default function Quiz() {
  const round = useRound();
  if (round.answers.length >= round.room.questions.length)
    return <Navigate replace to="/results" />;
  return (
    <Question
      key={[round.room.code, round.answers.length, round.deadline].join("-")}
      round={round}
    />
  );
}
