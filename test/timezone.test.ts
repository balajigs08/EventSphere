
import { describe, expect, it } from "vitest";
import { createDbClient } from "../server/db-client";
import { testDatabaseUrl } from "../scripts/test-database";

describe("database timezone", () => {
  it("uses UTC and preserves timestamp values", async () => {
    const db = createDbClient(testDatabaseUrl());

    try {
      const [result] = await db.$queryRaw<
        { timezone: string; instant: Date }[]
      >`
        SELECT
          current_setting('TimeZone') AS timezone,
          TIMESTAMPTZ '2026-12-18 13:00:00+00' AS instant
      `;

      expect(result.timezone).toBe("UTC");
      expect(result.instant.toISOString()).toBe(
        "2026-12-18T13:00:00.000Z",
      );
    } finally {
      await db.$disconnect();
    }
  });
});
