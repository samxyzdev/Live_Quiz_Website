import type { Server } from "node:http";
import { extname, resolve } from "node:path";
import { roomHub } from "websocket";
import { socketViewer } from "./middleware/session";
import { accessibleRoom } from "./services/rooms";
import { roomSnapshot } from "./services/results";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { quizzesRouter } from "./routes/quizzes";
import { roomsRouter } from "./routes/rooms";
import { handleError } from "./middleware/error";
import { ApiError, methodNotAllowed, success } from "./utilities/http";

const cookieSecret = process.env.COOKIE_SECRET;
if (!cookieSecret) {
  throw new Error("COOKIE_SECRET is required to sign session cookies.");
}
if (process.env.NODE_ENV === "production" && cookieSecret.length < 32) {
  throw new Error("Use at least 32 random characters for COOKIE_SECRET in production.");
}

const port = Number(process.env.SERVER_PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("SERVER_PORT must be a valid TCP port.");
}

const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();
app.disable("x-powered-by");
app.disable("etag");
app.set("secureCookies", process.env.NODE_ENV === "production");

app.use((req, res, next) => {
  res.set("Cache-Control", "no-store").vary("Origin");
  // Reject disallowed browser writes before they can reach a controller.
  const origin = req.get("origin");
  if (origin && origin !== req.protocol + "://" + req.get("host") && !allowedOrigins.includes(origin)) {
    throw new ApiError(403, "origin_denied", "Origin is not allowed.");
  }
  next();
});

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  }),
);
app.use(express.json({ limit: "128kb" }));
app.use(cookieParser(cookieSecret));

app
  .route("/api/v1/health")
  .get((_req, res) => success(res, { status: "ok" }))
  .all(methodNotAllowed);
app.use("/api/v1/quizzes", quizzesRouter);
app.use("/api/v1/rooms", roomsRouter);

// A single origin lets QR deep links, signed HTTP cookies and WebSocket
// upgrades work on the same port without a separate proxy in Docker.
if (process.env.QUIZ_STATIC_DIR) {
  const root = resolve(process.env.QUIZ_STATIC_DIR);
  app.use(express.static(root, { index: false }));
  app.get("/{*path}", (req, res, next) => {
    if (req.path.startsWith("/api/") || extname(req.path) || !req.accepts("html")) {
      return next();
    }
    res.sendFile("index.html", { root });
  });
}

app.use((_req, res) => {
  res.status(404).json({ success: false, code: "not_found", message: "Route not found" });
});
app.use(handleError);

export function attachLiveRooms(server: Server) {
  return roomHub.attach(server, {
    async authorize(req, roomId) {
      const origin = req.headers.origin;
      const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
      if (!origin || (origin !== protocol + "://" + req.headers.host && !allowedOrigins.includes(origin))) {
        throw new ApiError(403, "origin_denied", "Origin is not allowed.");
      }
      await accessibleRoom(roomId, socketViewer(req.headers.cookie, roomId, cookieSecret!));
    },
    snapshot: roomSnapshot,
  });
}

// Importing the app in tests should not open a listening socket.
if (import.meta.main) {
  const server = app.listen(port, (error) => {
    if (error) {
      console.error("Live quiz API failed to listen", error.message);
      process.exitCode = 1;
      return;
    }
    console.log(`Running on port ${port}`);
  });
  attachLiveRooms(server);
}

export { app };
