const LOCAL_DEV_ORIGINS = new Set([
  "capacitor://localhost",
  "http://localhost",
  "https://localhost",
  "http://localhost:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:3001",
]);

function configuredOrigins() {
  return new Set(
    String(process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map(origin => origin.trim().replace(/\/$/, ""))
      .filter(Boolean)
  );
}

export function isAllowedCorsOrigin(origin: string | undefined, nodeEnv = process.env.NODE_ENV) {
  if (!origin) return false;
  const normalized = origin.replace(/\/$/, "");
  if (configuredOrigins().has(normalized)) return true;
  if (nodeEnv !== "production" && LOCAL_DEV_ORIGINS.has(normalized)) return true;

  try {
    const url = new URL(normalized);
    if (url.protocol !== "https:") return false;
    const hostname = url.hostname.toLowerCase();
    return hostname === "crazygames.com" || hostname.endsWith(".crazygames.com") || hostname === "poki.com" || hostname.endsWith(".poki.com");
  } catch {
    return false;
  }
}

export function resolveServerPort(nodeEnv = process.env.NODE_ENV, rawPort = process.env.PORT) {
  if (rawPort) {
    const port = Number.parseInt(rawPort, 10);
    if (Number.isInteger(port) && port > 0 && port < 65536) return port;
    throw new Error(`Invalid PORT value: ${rawPort}`);
  }
  if (nodeEnv === "production") {
    throw new Error("PORT must be set in production");
  }
  return 3000;
}
