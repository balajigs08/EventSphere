
import bcrypt from "bcryptjs";
import { createDbClient } from "../server/db-client";

async function rotateAdminPassword() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const databaseUrl = process.env.DATABASE_URL;

  if (!email || !password) {
    throw new Error("Administrator credentials are missing.");
  }

  if (
    password.length < 12 ||
    Buffer.byteLength(password) > 72 ||
    password === "choose-a-unique-long-password"
  ) {
    throw new Error("Invalid administrator password.");
  }

  if (
    !databaseUrl ||
    new URL(databaseUrl).pathname !== "/eventsphere"
  ) {
    throw new Error("Expected the EventSphere application database.");
  }

  const db = createDbClient(databaseUrl);

  try {
    const result = await db.user.updateMany({
      where: {
        email,
        role: "ADMIN",
      },
      data: {
        hash: await bcrypt.hash(password, 12),
      },
    });

    if (result.count !== 1) {
      throw new Error("Administrator account not found.");
    }

    console.log("Administrator password updated successfully.");
  } finally {
    await db.$disconnect();
  }
}

rotateAdminPassword().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
