import { useState } from "react";
import { Form, Link } from "react-router";
import { type Round, standings } from "~/quiz/model";
import { FeedbackControls } from "./feedback";
import { Icon, Book } from "./icons";
import { Dialog, CopyCode } from "./dialog";
import { Avatar } from "./illustrations";

interface HeaderProps {
  back?: string;
  round?: Round;
  playing?: boolean;
  finished?: boolean;
  lobby?: boolean;
}

export function Header({ back, round, playing, finished, lobby }: HeaderProps) {
  const [panel, setPanel] = useState<"details" | "players" | null>(null);
  const players = round && standings(round);
  const current = round ? round.answers.length + 1 : 0;
  const total = round?.room.questions.length ?? 0;
  const position = "Question " + current + " of " + total;

  return (
    <>
      <header className={playing ? "topbar playing" : "topbar"}>
        {back && (
          <Link
            to={back}
            aria-label="Back"
            title={back === "/join" ? "Join or create a quiz" : "Back"}
            className="icon-button back"
          >
            <Icon name="back" />
          </Link>
        )}
        {playing ? (
          <button
            className="progress-button"
            aria-label={position + ". Quiz details"}
            title={position}
            onClick={() => setPanel("details")}
          >
            <span className="track">
              <span style={{ width: (100 * current) / total + "%" }} />
            </span>
          </button>
        ) : (
          <Link to="/join" className="brand">
            <Book />
            Live Quiz
          </Link>
        )}
        {round && players && (
          <div className="room-info">
            {!finished && (
              <span className="live">
                <span /> LIVE
              </span>
            )}
            <button className="chip" onClick={() => setPanel("details")}>
              Room {round.room.code}
            </button>
            <button
              className="chip"
              onClick={() => setPanel("players")}
              aria-label={players.length + " players"}
              title="View players"
            >
              <Icon name="players" />
              {players.length}
            </button>
          </div>
        )}
        {!lobby && <FeedbackControls />}
      </header>
      {panel && round && players && (
        <Dialog
          title={
            panel === "details" ? round.room.title : players.length + " players"
          }
          close={() => setPanel(null)}
        >
          {panel === "details" ? (
            <div className="grid gap-4">
              <p>
                {playing ? position : total + " questions"} ·{" "}
                {round.room.seconds}s per question
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                Room code <CopyCode code={round.room.code} />
              </div>
              <p className="text-sm">
                {round.preview
                  ? "This example starts on question 5 with four sample answers. Restart for a fresh attempt."
                  : "This room runs in your browser with simulated classmates."}
              </p>
              <Form action="/lobby" method="post">
                <button
                  className="secondary w-full"
                  name="intent"
                  value="restart"
                >
                  Start from question 1
                </button>
              </Form>
              <Link className="secondary" to="/create">
                Create a quiz
              </Link>
              <Link className="text-link" to="/join">
                Join another room
              </Link>
            </div>
          ) : (
            <div className="roster">
              {players.map((player) => (
                <div key={player.id} className="flex items-center gap-3">
                  <Avatar id={player.id} />
                  <span>
                    {player.name}
                    {!player.id && player.name !== "You" ? " (you)" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
          {playing && (
            <Link className="primary w-full" to="/leaderboard">
              <Icon name="trophy" /> Live leaderboard
            </Link>
          )}
        </Dialog>
      )}
    </>
  );
}
