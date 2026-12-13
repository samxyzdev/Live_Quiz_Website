import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utilities/http";

function normalize(error: unknown) {
  if (error instanceof ApiError) return error;
  if (error instanceof URIError) return new ApiError(400, "invalid_path", "Invalid URL encoding.");
  if (error && typeof error === "object" && "type" in error) {
    switch (error.type) {
      case "entity.parse.failed":
        return new ApiError(400, "invalid_json", "The request body must be valid JSON.");
      case "entity.too.large":
        return new ApiError(413, "body_too_large", "Request bodies must be at most 128 KB.");
      case "charset.unsupported":
      case "encoding.unsupported":
        return new ApiError(415, "unsupported_encoding", "Send UTF-8 JSON.");
    }
  }

  // Never send SQL statements, answer keys or connection details to clients.
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  const code = cause && typeof cause === "object" && "code" in cause ? cause.code : undefined;
  console.error("Quiz API request failed", error instanceof Error ? error.name : "Error", code);
  if (code === "ECONNREFUSED" || code === "ETIMEDOUT" || code === "ENOTFOUND") {
    return new ApiError(503, "database_unavailable", "Database is unavailable.");
  }
  return new ApiError(500, "internal_error", "Could not process this request.");
}

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    const issues = error.issues.map(({ path, message }) => ({ path, message }));
    res
      .status(400)
      .json({ success: false, code: "invalid_input", message: "Check the supplied fields.", issues });
    return;
  }
  const { status, code, message } = normalize(error);
  res.status(status).json({ success: false, code, message });
};
