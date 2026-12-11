import { bookings } from "./bookings";
import { events } from "./events";
import express from "express";
import { identity } from "./auth";
import { errors } from "./http";
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  const auth = identity(process.env.JWT_SECRET ?? "");
  app.use("/api/auth", auth.router);
  app.use("/api", auth.protect);
  app.use("/api/events", events);
  app.use("/api", bookings);
  app.use(errors);
  return app;
}
