import { Navigate } from "react-router";
import { Scoreboard } from "~/components/standings";
import { useRound } from "./room";

export default function Results() {
  const round = useRound();
  if (round.answers.length !== round.room.questions.length)
    return <Navigate replace to="/leaderboard" />;
  return <Scoreboard round={round} final />;
}
