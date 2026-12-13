import { useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Header } from "~/components/header";
import { Scene } from "~/components/illustrations";
import { useRound } from "./room";

export default function Waiting() {
  const round = useRound();
  const navigate = useNavigate();
  const done = round.answers.length === round.room.questions.length;
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(
      () => void navigate("/results", { replace: true }),
      4200,
    );
    return () => clearTimeout(timer);
  }, [navigate, done]);

  if (!done) return <Navigate replace to="/quiz" />;
  return (
    <>
      <title>Waiting for results · Live Quiz</title>
      <Header round={round} back="/join" />
      <main className="center-page waiting-page">
        <div className="complete-count">
          <span className="track">
            <span className="w-full" />
          </span>
          {round.answers.length}/{round.room.questions.length}
        </div>
        <Scene kind="waiting" />
        <h1>Waiting for results</h1>
        <p className="subtitle" role="status">
          The quiz has ended. We’re calculating the final scores…
        </p>
        <div className="dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <Link className="text-link" replace to="/results">
          View results now
        </Link>
      </main>
    </>
  );
}
