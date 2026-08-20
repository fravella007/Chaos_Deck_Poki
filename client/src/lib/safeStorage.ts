type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function resolveStorage(kind: "local" | "session"): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    const storage = kind === "local" ? window.localStorage : window.sessionStorage;
    const probe = `__chaosdeck_${kind}_probe__`;
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export const safeStorage = {
  getItem(kind: "local" | "session", key: string) {
    try { return resolveStorage(kind)?.getItem(key) ?? null; } catch { return null; }
  },
  setItem(kind: "local" | "session", key: string, value: string) {
    try { resolveStorage(kind)?.setItem(key, value); } catch { /* incognito/private mode */ }
  },
  removeItem(kind: "local" | "session", key: string) {
    try { resolveStorage(kind)?.removeItem(key); } catch { /* incognito/private mode */ }
  },
};
