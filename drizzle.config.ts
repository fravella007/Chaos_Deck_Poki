import { defineConfig } from "drizzle-kit";
import fs from "node:fs";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run drizzle commands");
}

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle",
  dialect: "mysql",
  dbCredentials: {
    url: connectionString,
    ssl: {
      ca: fs.readFileSync("./ca.pem", "utf8"),
      rejectUnauthorized: true,
    },
  },
});