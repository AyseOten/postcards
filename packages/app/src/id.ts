/**
 * A random id for a new list or item. `crypto.randomUUID` exists only in secure contexts
 * (https, localhost) and not in every phone engine; elsewhere the fallback is used.
 */
export function newId(): string {
  const crypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  const uuid = crypto?.randomUUID?.();
  if (uuid) return uuid;
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
