import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router";
import type { Leaderboard, RoomStatus } from "@repo/zod";
import { Avatar, Scene } from "~/components/illustrations";
import { Icon } from "~/components/icons";
import { guestLabel } from "./api";

export function Connection({
  status,
  connected,
}: {
  status: RoomStatus;
  connected: boolean;
}) {
  const active = status === "waiting" || status === "live";
  const text = !active
    ? status === "finished"
      ? "Finished"
      : "Cancelled"
    : !connected
      ? "Reconnecting…"
      : status === "waiting"
        ? "Lobby"
        : "Live";
  return (
    <span
      className="connection"
      data-state={active && !connected ? "offline" : status}
    >
      {text}
    </span>
  );
}

export function Standings({
  rows,
  me,
  total,
  status,
}: {
  rows: Leaderboard;
  me?: string;
  total: number;
  status: RoomStatus;
}) {
  const list = useRef<HTMLOListElement>(null);
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const previous = positions.current;
    const current = new Map<string, number>();
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    for (const row of list.current?.querySelectorAll("li") ?? []) {
      const id = row.dataset.id!;
      const top = row.offsetTop;
      const before = previous.get(id);
      current.set(id, top);
      if (!reduce && before !== undefined && before !== top) {
        row.animate(
          [
            { transform: "translateY(" + (before - top) + "px)" },
            { transform: "none" },
          ],
          { duration: 420, easing: "cubic-bezier(.21,.76,.25,1)" },
        );
      }
    }
    positions.current = current;
  }, [rows]);

  const ended = status === "finished" || status === "cancelled";
  const ranked = ended || rows.some((player) => player.completedCount > 0);
  if (!rows.length)
    return (
      <div className="board-empty">
        <Scene kind="lobby" />
        <h2>{ended ? "No players joined" : "Waiting for players"}</h2>
        {!ended && <p>Scan the QR code to take a spot on the board.</p>}
      </div>
    );

  return (
    <ol className="live-ranking" ref={list} aria-label="Quiz standings">
      {rows.map((player) => (
        <li
          key={player.participantId}
          data-id={player.participantId}
          data-top={player.score > 0 ? player.rank : 0}
          aria-current={player.participantId === me ? "true" : undefined}
        >
          <span className="place">{ranked ? player.rank : "–"}</span>
          <Avatar id={parseInt(player.participantId.slice(0, 6), 16)} />
          <div className="live-name">
            <strong>
              {player.displayName || guestLabel(player.participantId)}
              {player.participantId === me ? " (you)" : ""}
            </strong>
            <div className="answer-track">
              <span
                style={{ width: (player.completedCount / total) * 100 + "%" }}
              />
            </div>
          </div>
          <span className="live-correct">
            <Icon name="check" size={17} />
            {player.correctCount}
          </span>
          <b className="live-points">
            {player.score.toLocaleString("en-US")} <small>pts</small>
          </b>
        </li>
      ))}
    </ol>
  );
}

export function RoomError({ error }: { error: string }) {
  return (
    <main className="center-page">
      <Scene kind="join" />
      <h1>Room unavailable</h1>
      <p className="subtitle" role="alert">
        {error}
      </p>
      <button className="primary" onClick={() => location.reload()}>
        Try again
      </button>
      <Link className="text-link" to="/join">
        Join with a code
      </Link>
    </main>
  );
}

export function LoadingRoom() {
  return (
    <main className="center-page">
      <span className="subtitle" role="status">
        Connecting to the room…
      </span>
    </main>
  );
}
