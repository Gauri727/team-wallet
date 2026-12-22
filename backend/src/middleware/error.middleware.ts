
import { Request, Response, NextFunction } from "express";

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error(error);

  if (res.headersSent) {
    return;
  }

  return res.status(500).json({
    code: "INTERNAL_ERROR",
    detail: "An unexpected server error occurred."
  });
}
