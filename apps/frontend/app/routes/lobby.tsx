import { Link, redirect } from "react-router";
import type { Route } from "./+types/lobby";
import { useRound } from "./room";
import { Header } from "~/components/header";
import { Avatar, Scene } from "~/components/illustrations";
import { CopyCode } from "~/components/dialog";
import { StartButton } from "~/components/start-button";
import { FeedbackControls } from "~/components/feedback";
import { type Round, freshRound, standings } from "~/quiz/model";
import { beginQuestion, getRound } from "~/quiz/storage";

export async function clientAction({ request }: Route.ClientActionArgs) {
  const form = await request.formData();
  const round = getRound();
  if (form.get("intent") === "restart") {
    beginQuestion(freshRound(round.room, round.name, round.host));
  } else if (!round.deadline) {
    beginQuestion(round);
  }
  return redirect("/quiz");
}

function Players({ round }: { round: Round }) {
  const players = standings(round);
  return (
    <div className="player-pile" aria-label={players.length + " players"}>
      {players.slice(0, 7).map(({ id }) => (
        <Avatar key={id} id={id} />
      ))}
      {players.length > 7 && <span>+{players.length - 7} more</span>}
    </div>
  );
}

export default function Lobby() {
  const round = useRound();
  const { room, host } = round;
  return (
    <>
      <title>Waiting lobby · Live Quiz</title>
      <Header back="/join" round={round} lobby />
      <main className="center-page lobby-page">
        <FeedbackControls expanded />
        <Scene kind="lobby" />
        <h1>
          {host ? (
            "Ready to start?"
          ) : (
            <>
              Waiting for the host
              <br />
              to start the quiz…
            </>
          )}
        </h1>
        <p className="subtitle">
          {room.title} · {room.questions.length} questions · {room.seconds}s
          each
        </p>
        <div className="panel lobby-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <strong>Room code</strong>
            <CopyCode code={room.code} />
          </div>
          <Players round={round} />
          <p>
            This local demo uses simulated players. Open another tab in this
            browser to try the room code.
          </p>
        </div>
        <StartButton
          restart={
            round.preview || round.answers.length === room.questions.length
          }
        >
          {host ? "Start quiz" : "Start demo"}
        </StartButton>
        <Link className="text-link" to="/join">
          Leave room
        </Link>
      </main>
    </>
  );
}
