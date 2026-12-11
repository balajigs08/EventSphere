import type { Prisma } from "@prisma/client";
export async function lockEvent(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Event" WHERE id=${id} FOR UPDATE`;
  return tx.event.findUniqueOrThrow({ where: { id } });
}
