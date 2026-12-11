import express from "express";
import path from "node:path";
import { createApp } from "./app";
import { db } from "./http";
const app = createApp();
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint not found." });
});
app.use(express.static(path.resolve("dist")));
app.get("/{*path}", (_req, res) =>
  res.sendFile(path.resolve("dist/index.html")),
);
const server = app.listen(Number(process.env.PORT) || 4000, () =>
  console.log("EventSphere listening"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await db.$disconnect();
      process.exit(0);
    }),
  );
