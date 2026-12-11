import { Prisma, PrismaClient } from "@prisma/client";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
export const db = new PrismaClient();
export class Problem extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export const admin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== "ADMIN")
    throw new Problem(403, "Administrator access required.");
  next();
};
export const errors: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: error.issues
        .map((i) => i.path.join(".") + " " + i.message)
        .join(", "),
    });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002")
      error = new Problem(
        409,
        error.meta?.modelName === "Event"
          ? "That event code already exists."
          : "That email address is already registered.",
      );
    if (error.code === "P2025") error = new Problem(404, "Record not found.");
    if (error.code === "P2003")
      error = new Problem(
        409,
        "This event has booking history and cannot be deleted.",
      );
  }
  const status =
    error instanceof Problem
      ? error.status
      : error.status === 400
        ? 400
        : error.status === 413
          ? 413
          : 500;
  if (status === 500) console.error(error);
  res.status(status).json({
    error: status === 500 ? "An unexpected error occurred." : error.message,
  });
};
