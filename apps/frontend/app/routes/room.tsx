import { Outlet, useOutletContext } from "react-router";
import type { Route } from "./+types/room";
import { getRound } from "~/quiz/storage";
import type { Round } from "~/quiz/model";

export function clientLoader() {
  return getRound();
}

export function HydrateFallback() {
  return (
    <main className="center-page">
      <span className="loading" role="status">
        Loading quiz…
      </span>
    </main>
  );
}

export function useRound() {
  return useOutletContext<Round>();
}

export default function RoomLayout({ loaderData }: Route.ComponentProps) {
  return <Outlet context={loaderData} />;
}
