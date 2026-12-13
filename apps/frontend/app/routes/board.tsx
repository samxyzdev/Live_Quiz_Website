import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import type { LiveSnapshot } from "@repo/zod";
import type { Route } from "./+types/board";
import { Book, Icon } from "~/components/icons";
import { Dialog } from "~/components/dialog";
import { Scene } from "~/components/illustrations";
import {
  api,
  getSnapshot,
  isLoopback,
  joinLink,
  message,
  type LiveRoom,
} from "~/live/api";
import {
  Connection,
  LoadingRoom,
  RoomError,
  Standings,
} from "~/live/standings";
import { useLiveRoom } from "~/live/use-live-room";

export const HydrateFallback = LoadingRoom;

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  try {
    const room = await api<LiveRoom>("/rooms/" + params.roomId);
    if (!room.isHost)
      return { error: "Only the host can open this dashboard." };
    const snapshot = await getSnapshot(room.id);
    return { room, snapshot };
  } catch (error) {
    return { error: message(error) };
  }
}

function Invite({ room }: { room: LiveRoom }) {
  const url = joinLink(room.id);
  const [expanded, setExpanded] = useState(false);
  const [copy, setCopy] = useState("Copy join link");
  if (isLoopback(url)) {
    return (
      <section className="invite board-card">
        <h2>Room code</h2>
        <strong className="invite-code">{room.code}</strong>
        <p className="board-warning" role="status">
          No network address found. Connect to Wi-Fi and restart the frontend to
          generate a QR code for phones.
        </p>
      </section>
    );
  }
  const qr = (
    <QRCodeSVG
      value={url.href}
      size={512}
      level="M"
      marginSize={4}
      fgColor="#171329"
      title="Scan to join the quiz"
    />
  );
  return (
    <section className="invite board-card">
      <h2>Scan to join</h2>
      <button
        className="room-qr"
        onClick={() => setExpanded(true)}
        aria-label="Enlarge QR code"
      >
        {qr}
      </button>
      <span className="code-caption">Room code</span>
      <strong className="invite-code">{room.code}</strong>
      <button
        className="text-link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url.href);
            setCopy("Link copied");
            setTimeout(() => setCopy("Copy join link"), 2000);
          } catch {
            setCopy(url.href);
          }
        }}
      >
        <Icon name="copy" size={18} />
        <span className="select-all">{copy}</span>
      </button>
      {expanded && (
        <Dialog title={"Room " + room.code} close={() => setExpanded(false)}>
          <div className="expanded-qr">{qr}</div>
          <p className="select-all break-all text-center">{url.href}</p>
        </Dialog>
      )}
    </section>
  );
}

function Dashboard({
  room,
  initial,
}: {
  room: LiveRoom;
  initial: LiveSnapshot;
}) {
  const { snapshot, connected, setSnapshot } = useLiveRoom(initial);
  const { status, leaderboard } = snapshot;
  const [query] = useSearchParams();
  const [error, setError] = useState(
    query.has("startFailed") && status === "waiting"
      ? "Could not start automatically. Select Start quiz to try again."
      : "",
  );
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"finish" | "cancel" | null>(null);
  const active = status === "waiting" || status === "live";
  const complete = leaderboard.filter(
    (row) => row.completedCount === room.questionCount,
  ).length;
  async function change(action: "start" | "finish" | "cancel") {
    setBusy(true);
    setError("");
    try {
      await api("/rooms/" + room.id + "/" + action, {});
      const updated = await getSnapshot(room.id);
      // Keep newer WebSocket messages if they arrived during the HTTP request.
      setSnapshot((current) => (current === snapshot ? updated : current));
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <>
      <title>{room.title + " · Smartboard"}</title>
      <header className="topbar board-bar">
        <Link to="/create" className="brand">
          <Book />
          Live Quiz
        </Link>
        <Connection status={status} connected={connected} />
        {active && (
          <button
            type="button"
            className="text-link cancel-room"
            disabled={busy}
            onClick={() => setConfirm("cancel")}
          >
            Cancel room
          </button>
        )}
        {status === "waiting" && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => void change("start")}
          >
            Start quiz <Icon name="arrow" size={20} />
          </button>
        )}
        {status === "live" && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => setConfirm("finish")}
          >
            Finish quiz
          </button>
        )}
        {!active && (
          <Link className="primary" to="/create">
            New quiz
          </Link>
        )}
      </header>
      <main className="board-page">
        <div className="board-heading">
          <h1>{room.title}</h1>
          <p>
            {room.questionCount}{" "}
            {room.questionCount === 1 ? "question" : "questions"} <span>·</span>{" "}
            {room.secondsPerQuestion}s each
          </p>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="board-grid">
          {active ? (
            <Invite room={room} />
          ) : (
            <section className="invite board-card">
              <Scene kind="trophy" />
              <h2>
                {status === "finished" ? "Quiz complete" : "Room cancelled"}
              </h2>
              <p>
                {complete} of {leaderboard.length} finished
              </p>
            </section>
          )}
          <section className="score-card board-card">
            <div className="board-summary">
              <h2>
                <Icon name="trophy" size={30} />
                {status === "finished" ? "Final standings" : "Leaderboard"}
              </h2>
              <span aria-live="polite">
                <Icon name="players" size={21} />
                {leaderboard.length} / {room.maxPlayers}
              </span>
            </div>
            <Standings
              status={status}
              rows={leaderboard}
              total={room.questionCount}
            />
            <footer className="board-footer">
              <span>
                {status === "waiting"
                  ? "1,000 points per correct answer"
                  : complete + " of " + leaderboard.length + " finished"}
              </span>
              <span>
                <Icon name="check" size={17} /> Correct answers
              </span>
            </footer>
          </section>
        </div>
      </main>
      {confirm && (
        <Dialog
          title={
            confirm === "finish" ? "Finish the quiz?" : "Cancel this room?"
          }
          close={() => setConfirm(null)}
        >
          <p>
            {confirm === "finish"
              ? "This stops new answers and shares the results with everyone."
              : "Everyone will be disconnected from the quiz. Results won’t be released."}
          </p>
          <div className="flex gap-3 justify-end mt-5">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => setConfirm(null)}
            >
              Go back
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => void change(confirm)}
            >
              {confirm === "finish" ? "Show results" : "Cancel room"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function Board({ loaderData }: Route.ComponentProps) {
  if (!loaderData.room) return <RoomError error={loaderData.error} />;
  return (
    <Dashboard
      key={loaderData.room.id}
      room={loaderData.room}
      initial={loaderData.snapshot}
    />
  );
}
