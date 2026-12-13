import { Scoreboard } from "~/components/standings";
import { useRound } from "./room";

export default function Leaderboard() {
  return <Scoreboard round={useRound()} />;
}
