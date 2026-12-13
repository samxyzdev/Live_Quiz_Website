import { Link, Navigate } from "react-router";
import { Header } from "~/components/header";
import { Icon } from "~/components/icons";
import { StartButton } from "~/components/start-button";
import { score } from "~/quiz/model";
import { useRound } from "./room";

export default function Review() {
  const round = useRound();
  const count = round.answers.length;
  if (count !== round.room.questions.length)
    return <Navigate replace to="/leaderboard" />;
  return (
    <>
      <title>Review answers · Live Quiz</title>
      <Header back="/results" round={round} finished />
      <main className="center-page review-page">
        <h1>Review answers</h1>
        <p className="subtitle">
          {score(round)} of {count} correct · {score(round) * 1000} points
        </p>
        <ol className="review-list">
          {round.room.questions.map(({ text, choices, correct }, i) => {
            const answer = round.answers[i];
            const right = answer === correct;
            return (
              <li key={i} className="panel">
                <h2>
                  {i + 1}. {text}
                </h2>
                <p className={right ? "right" : "wrong"}>
                  <Icon name={right ? "check" : "close"} size={20} />
                  {answer === null
                    ? "Time expired"
                    : "Your answer was " + choices[answer]}
                </p>
                {!right && (
                  <p className="right">
                    <Icon name="check" size={20} />
                    Correct answer is {choices[correct]}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <StartButton restart>Play again</StartButton>
        <Link to="/results" className="text-link">
          Back to results
        </Link>
      </main>
    </>
  );
}
