import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

export const AUTH_COOKIE_NAME = "zomg_pad_auth";

const jwtSecret: string = process.env.JWT_SECRET ?? "";

if (!jwtSecret) {
  throw new Error("JWT_SECRET is required in environment variables.");
}

export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 1000 * 60 * 60 * 24 * 30
};

export function signAuthToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, jwtSecret, {
    expiresIn: "30d"
  });
}

export function clearAuthCookie(response: Response): void {
  response.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS);
}

export function requireAuth(request: Request, response: Response, next: NextFunction): void {
  const token = request.cookies?.[AUTH_COOKIE_NAME] as string | undefined;

  if (!token) {
    response.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const payload = jwt.verify(token, jwtSecret) as JwtPayload;
    const userId = Number(payload.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      response.status(401).json({ error: "Unauthorized" });
      return;
    }

    request.userId = userId;
    next();
  } catch {
    response.status(401).json({ error: "Unauthorized" });
  }
}