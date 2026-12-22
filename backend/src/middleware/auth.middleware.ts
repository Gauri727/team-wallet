
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    businessId: string;
  };
}

export function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({
      code: "UNAUTHENTICATED",
      detail: "Authentication token is required."
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      code: "INTERNAL_ERROR",
      detail: "Authentication configuration error."
    });
  }

  try {
    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === "string" ||
      !decoded.sub ||
      typeof decoded.businessId !== "string"
    ) {
      throw new Error("Invalid token payload");
    }

    req.user = {
      userId: decoded.sub,
      businessId: decoded.businessId
    };

    next();
  } catch {
    return res.status(401).json({
      code: "UNAUTHENTICATED",
      detail: "Invalid or expired authentication token."
    });
  }
}
