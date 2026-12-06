/**
 * A random id for a new list or item. `crypto.randomUUID` exists only in secure contexts
 * (https, localhost); a phone testing over the local network uses the fallback.
 */
export function newId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
