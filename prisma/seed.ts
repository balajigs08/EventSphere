import { createDbClient } from "../server/db-client";
import bcrypt from "bcryptjs";
import { z } from "zod";
const db = createDbClient();
async function seed() {
  const email = z
    .string()
    .email()
    .parse(process.env.ADMIN_EMAIL)
    .trim()
    .toLowerCase();
  const password = z
    .string()
    .min(12)
    .refine(
      (s) =>
        Buffer.byteLength(s) <= 72 && s !== "choose-a-unique-long-password",
      "Change the example password",
    )
    .parse(process.env.ADMIN_PASSWORD);
  const existing = await db.user.findUnique({ where: { email } });
  if (existing && existing.role !== "ADMIN")
    throw new Error("Seed administrator email already belongs to a customer.");
  if (!existing)
    await db.user.create({
      data: { email, hash: await bcrypt.hash(password, 12), role: "ADMIN" },
    });
  const events = [
    [
      "LOW-FREQ",
      "Low Frequency Sessions",
      "Music",
      "The Courtyard, Bengaluru",
      125000,
      48,
    ],
    [
      "FORM-OPEN",
      "Open Form Assembly",
      "Design",
      "Design District, Bengaluru",
      85000,
      72,
    ],
    [
      "DAWN-RUN",
      "Dawn Run Club",
      "Sports",
      "Cubbon Park, Bengaluru",
      35000,
      32,
    ],
    [
      "AFTER-HOURS",
      "After Hours Theatre",
      "Theatre",
      "Black Box Studio, Bengaluru",
      65000,
      24,
    ],
    [
      "INK-LAB",
      "Independent Print Fair",
      "Art",
      "Foundry Hall, Bengaluru",
      25000,
      80,
    ],
    [
      "FIELD-NOTES",
      "Field Notes Live",
      "Conference",
      "Assembly House, Bengaluru",
      95000,
      0,
    ],
  ] as const;
  for (const [
    i,
    [code, name, category, venue, priceCents, seats],
  ] of events.entries()) {
    const startsAt = new Date();
    startsAt.setUTCDate(startsAt.getUTCDate() + 7 + 3 * i);
    startsAt.setUTCHours(13, 0, 0, 0);
    await db.event.upsert({
      where: { code },
      update: {},
      create: { code, name, category, venue, priceCents, seats, startsAt },
    });
  }
}
try {
  await seed();
} finally {
  await db.$disconnect();
}
