export function quote(
  tickets: number,
  seats: number,
  startsAt: Date,
  unitCents: number,
  now: Date,
): number {
  if (!Number.isSafeInteger(tickets) || tickets < 1)
    throw new Error("Choose a whole number of at least one ticket.");
  if (startsAt <= now) throw new Error("This event has started.");
  if (tickets > seats) throw new Error("Too few seats available.");
  return tickets * unitCents;
}
