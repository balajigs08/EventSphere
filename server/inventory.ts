import type { Prisma } from "../generated/prisma/client";
export async function lockEvent(
  tx: Prisma.TransactionClient,
  id: string,
  scope: "active" | "includingRemoved" = "active",
) {
  await tx.$queryRaw`SELECT id FROM "Event" WHERE id=${id} FOR UPDATE`;
  return tx.event.findUniqueOrThrow({
    where: { id, removedAt: scope === "active" ? null : undefined },
  });
}
