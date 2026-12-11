import { randomUUID } from "node:crypto";
const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("_test"))
  throw new Error("Use a dedicated TEST_DATABASE_URL ending in _test");
process.env.DATABASE_URL = url;
process.env.JWT_SECRET = randomUUID() + randomUUID();
