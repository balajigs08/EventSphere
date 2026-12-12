import { Router } from "express";
import type { Booking } from "../generated/prisma/client";
import { z } from "zod";
import { db, Problem } from "./http";
import { lockEvent } from "./inventory";
import { quote } from "./purchase";

export const bookings = Router();
const present = (b: Booking) => ({ ...b, totalCents: b.totalCents.toNumber() });
bookings.post("/events/:id/book", async (req, res) => {
  const { tickets } = z
    .object({ tickets: z.number().int().min(1) })
    .parse(req.body);
  const eventId = req.params.id,
    userId = res.locals.user.id;
  const booking = await db.$transaction(async (tx) => {
    const event = await lockEvent(tx, eventId);
    let totalCents;
    try {
      totalCents = quote(
        tickets,
        event.seats,
        event.startsAt,
        event.priceCents,
        new Date(),
      );
    } catch (error) {
      throw new Problem(409, (error as Error).message);
    }
    await tx.event.update({
      where: { id: eventId },
      data: { seats: { decrement: tickets } },
    });
    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalCents,
        unitPriceCents: event.priceCents,
      },
    });
  });
  res.status(201).json(present(booking));
});
bookings.get("/bookings/me", async (_req, res) => {
  const rows = await db.booking.findMany({
    where: { userId: res.locals.user.id },
    include: { event: true },
    orderBy: { bookedAt: "desc" },
  });
  res.json(rows.map(present));
});
bookings.post("/bookings/:id/cancel", async (req, res) => {
  const id = req.params.id;
  const booking = await db.$transaction(async (tx) => {
    const previous = await tx.booking.findUniqueOrThrow({ where: { id } });
    if (previous.userId !== res.locals.user.id)
      throw new Problem(403, "Only the booking owner can cancel.");
    const event = await lockEvent(tx, previous.eventId, "includingRemoved");
    if (event.startsAt <= new Date())
      throw new Problem(409, "This event has started.");
    const changed = await tx.booking.updateMany({
      where: { id, status: "CONFIRMED" },
      data: { status: "CANCELLED" },
    });
    if (!changed.count)
      throw new Problem(409, "This booking has already been cancelled.");
    await tx.event.update({
      where: { id: event.id },
      data: { seats: { increment: previous.tickets } },
    });
    return tx.booking.findUniqueOrThrow({ where: { id } });
  });
  res.json(present(booking));
});
