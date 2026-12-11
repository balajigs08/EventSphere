import { Router, type RequestHandler } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db, Problem } from "./http";
const credentials = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((s) => s.toLowerCase()),
  password: z
    .string()
    .min(8)
    .refine((s) => Buffer.byteLength(s) <= 72, "Use 72 bytes or fewer."),
});
export function identity(secret: string) {
  if (Buffer.byteLength(secret) < 32 || secret.startsWith("replace-with-"))
    throw new Error("Set a random JWT_SECRET of at least 32 bytes.");
  const router = Router();
  const session = (user: { id: string; email: string; role: string }) => ({
    user: { id: user.id, email: user.email, role: user.role },
    token: jwt.sign({}, secret, {
      subject: user.id,
      algorithm: "HS256",
      expiresIn: "2h",
      issuer: "eventsphere",
    }),
  });
  router.post("/register", async (req, res) => {
    const { email, password } = credentials.parse(req.body);
    const user = await db.user.create({
      data: { email, hash: await bcrypt.hash(password, 12) },
    });
    res.status(201).json(session(user));
  });
  router.post("/login", async (req, res) => {
    const { email, password } = credentials.parse(req.body);
    const user = await db.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.hash)))
      throw new Problem(401, "Invalid email or password.");
    res.json(session(user));
  });
  const protect: RequestHandler = async (req, res, next) => {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    let id;
    try {
      const payload = jwt.verify(token ?? "", secret, {
        algorithms: ["HS256"],
        issuer: "eventsphere",
      });
      if (typeof payload !== "object" || typeof payload.sub !== "string")
        throw new Error();
      id = payload.sub;
    } catch {
      throw new Problem(401, "Please sign in again.");
    }
    const user = await db.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!user) throw new Problem(401, "Please sign in again.");
    res.locals.user = user;
    next();
  };
  return { router, protect };
}
