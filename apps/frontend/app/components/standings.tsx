import { useState } from "react";
import { Link } from "react-router";
import { Avatar, Scene } from "./illustrations";
import { Header } from "./header";
import { score, standings, type Round } from "~/quiz/model";
import { StartButton } from "./start-button";

const format = new Intl.NumberFormat("en-US");
type Player = ReturnType<typeof standings>[number];

function PlayerName({ player }: { player: Player }) {
  return (
    <span>
      {player.name}
      {player.id === 0 && player.name !== "You" && <small> (you)</small>}
    </span>
  );
}

export function Scoreboard({
  round,
  final = false,
}: {
  round: Round;
  final?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const players = standings(round);
  const [first, ...rest] = players;
  const rank = players.findIndex(({ id }) => id === 0) + 1;
  const count = round.answers.length;
  const total = round.room.questions.length;
  const finished = count === total;
  const title = final ? "Final results" : "Live leaderboard";
  return (
    <>
      <title>{title + " · Live Quiz"}</title>
      <Header
        round={round}
        back={final ? "/join" : finished ? "/results" : "/quiz"}
        finished={final}
      />
      <main className="center-page scoreboard">
        <h1>{title}</h1>
        <p className="subtitle">
          {round.room.title} · {count}/{total} questions
        </p>
        <section className="winner">
          <Scene kind="trophy" />
          <div className="winner-name">
            <small>1st place</small>
            <h2>
              <PlayerName player={first} />
            </h2>
            <strong>{format.format(first.points)} pts</strong>
          </div>
          <Avatar id={first.id} />
        </section>
        <div className="personal" aria-label="Your score">
          <span>
            Rank <b>#{rank}</b>
          </span>
          <span>
            Correct <b>{count ? score(round) + "/" + count : "0"}</b>
          </span>
          <span>
            Score <b>{format.format(players[rank - 1].points)}</b>
          </span>
        </div>
        {rest.length > 0 && (
          <section className="panel ranks" aria-label="Player rankings">
            <ol start={2}>
              {rest.slice(0, expanded ? rest.length : 4).map((p, i) => (
                <li key={p.id} className={p.id === 0 ? "you" : ""}>
                  <span className="rank">{i + 2}</span>
                  <Avatar id={p.id} />
                  <PlayerName player={p} />
                  <strong>{format.format(p.points)}</strong>
                </li>
              ))}
            </ol>
            {rest.length > 4 && (
              <button
                type="button"
                className="text-link"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded
                  ? "Show top 5"
                  : "View all " + players.length + " players"}
              </button>
            )}
          </section>
        )}
        {final ? (
          <>
            <Link className="primary action-form" to="/review">
              Review answers
            </Link>
            <div className="flex flex-wrap justify-center gap-4">
              <StartButton restart>Play again</StartButton>
              <Link className="text-link" to="/join">
                Join another room
              </Link>
            </div>
          </>
        ) : finished ? (
          <Link to="/results" className="primary action-form">
            View results
          </Link>
        ) : (
          <>
            {round.answers.at(-1) === null && (
              <p role="status">Time’s up. No answer was submitted.</p>
            )}
            <StartButton>
              {round.deadline || round.preview
                ? "Back to question"
                : count
                  ? "Next question"
                  : "Start quiz"}
            </StartButton>
          </>
        )}
      </main>
    </>
  );
}
