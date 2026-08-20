import "dotenv/config";

export const ENV = {
  cookieSecret: process.env.JWT_SECRET ?? "chaos-deck-local-development-secret",
  databaseUrl: process.env.DATABASE_URL ?? "",
  isProduction: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT ?? 3000),
};
