import { useEffect, useState } from "react";
import { LiveSnapshotSchema, type LiveSnapshot } from "@repo/zod";
import { getSnapshot } from "./api";

export function useLiveRoom(initial: LiveSnapshot) {
  const [snapshot, setSnapshot] = useState(initial);
  const [connected, setConnected] = useState(false);
  const { roomId } = initial;
  const closed =
    snapshot.status === "finished" || snapshot.status === "cancelled";

  useEffect(() => {
    if (closed) return;
    let stopped = false;
    let socket: WebSocket;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    const url = new URL("/api/v1/rooms/" + roomId + "/live", location.origin);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";

    function connect() {
      const ws = new WebSocket(url);
      socket = ws;
      ws.onmessage = (event) => {
        if (stopped || ws !== socket) return;
        try {
          const update = LiveSnapshotSchema.parse(JSON.parse(event.data));
          if (update.roomId !== roomId) return;
          attempts = 0;
          setConnected(true);
          setSnapshot(update);
        } catch {
          ws.close();
        }
      };
      ws.onclose = () => {
        if (stopped || ws !== socket) return;
        setConnected(false);
        // Keep the board usable during a proxy or Wi-Fi outage.
        void getSnapshot(roomId)
          .then((next) => {
            if (!stopped && socket === ws) setSnapshot(next);
          })
          .catch(() => {});
        timer = setTimeout(connect, Math.min(5000, 500 * 2 ** attempts++));
      };
    }
    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.close();
    };
  }, [roomId, closed]);
  return { snapshot, connected, setSnapshot };
}
