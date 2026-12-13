import type { RequestHandler, Response } from "express";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function success(res: Response, data: unknown, status = 200) {
  res.status(status).json({ success: true, data });
}

export const requireJson: RequestHandler = (req, _res, next) => {
  if (!req.is("application/json")) {
    throw new ApiError(415, "json_required", "Send an application/json body.");
  }
  next();
};

export function methodNotAllowed() {
  throw new ApiError(405, "method_not_allowed", "Method not allowed.");
}
