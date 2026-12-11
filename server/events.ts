import { Router } from "express";
import { z } from "zod";
import { lockEvent } from "./inventory";
import { admin, db, Problem } from "./http";
const label = z.string().trim().min(1).max(120);
const date = z
  .string()
  .datetime({ offset: true })
  .transform((s) => new Date(s));
const metadata = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,40}$/i)
    .transform((s) => s.toUpperCase()),
  name: label,
  venue: label,
  category: label,
  startsAt: date,
  priceCents: z.number().int().min(0).max(100000000),
});
const capacity = z.number().int().min(0).max(1000000);
const filters = z
  .object({
    name: label.optional(),
    venue: label.optional(),
    category: label.optional(),
    from: date.optional(),
    to: date.optional(),
    minPriceCents: z.coerce.number().int().nonnegative().optional(),
    maxPriceCents: z.coerce.number().int().nonnegative().optional(),
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, "Invalid date range")
  .refine(
    (f) => (f.minPriceCents ?? 0) <= (f.maxPriceCents ?? Infinity),
    "Invalid price range",
  );
export const events = Router();
events.get(["/", "/search"], async (req, res) => {
  const f = filters.parse(req.query);
  res.json(
    await db.event.findMany({
      where: {
        startsAt: { gt: new Date(), gte: f.from, lte: f.to },
        priceCents: { gte: f.minPriceCents, lte: f.maxPriceCents },
        name: { contains: f.name, mode: "insensitive" },
        venue: { contains: f.venue, mode: "insensitive" },
        category: { equals: f.category, mode: "insensitive" },
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
  );
});
events.post("/", admin, async (req, res) => {
  const data = metadata.extend({ seats: capacity }).strict().parse(req.body);
  res.status(201).json(await db.event.create({ data }));
});
events.put("/:id", admin, async (req, res) => {
  const data = metadata
    .partial()
    .strict()
    .refine((v) => Object.keys(v).length > 0, "Provide event details")
    .parse(req.body);
  res.json(
    await db.event.update({ where: { id: String(req.params.id) }, data }),
  );
});
events.post("/:id/add-seats", admin, async (req, res) => {
  const { seats } = z.object({ seats: capacity.min(1) }).parse(req.body);
  const id = String(req.params.id);
  const event = await db.$transaction(async (tx) => {
    const current = await lockEvent(tx, id);
    const reserved = await tx.booking.aggregate({
      where: { eventId: id, status: "CONFIRMED" },
      _sum: { tickets: true },
    });
    if (current.seats + (reserved._sum.tickets ?? 0) + seats > 1000000)
      throw new Problem(409, "Maximum event capacity is one million.");
    return tx.event.update({
      where: { id },
      data: { seats: { increment: seats } },
    });
  });
  res.json(event);
});
events.delete("/:id", admin, async (req, res) => {
  const id = String(req.params.id);
  await db.$transaction(async (tx) => {
    await lockEvent(tx, id);
    if (await tx.booking.count({ where: { eventId: id } }))
      throw new Problem(
        409,
        "This event has booking history and cannot be deleted.",
      );
    await tx.event.delete({ where: { id } });
  });
  res.sendStatus(204);
});
