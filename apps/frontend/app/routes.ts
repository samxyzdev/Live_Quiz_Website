import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  route("join", "routes/join.tsx"),
  route("create", "routes/create.tsx"),
  route("board/:roomId", "routes/board.tsx"),
  route("play/:roomId", "routes/player.tsx"),
  layout("routes/room.tsx", [
    index("routes/home.tsx"),
    route("quiz", "routes/quiz.tsx"),
    route("lobby", "routes/lobby.tsx"),
    route("leaderboard", "routes/leaderboard.tsx"),
    route("waiting", "routes/waiting.tsx"),
    route("results", "routes/results.tsx"),
    route("review", "routes/review.tsx"),
  ]),
] satisfies RouteConfig;
