import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { testDatabaseUrl } from "../scripts/test-database";
if (existsSync(".env")) process.loadEnvFile(".env");
process.env.DATABASE_URL = testDatabaseUrl();
process.env.JWT_SECRET = randomUUID() + randomUUID();
