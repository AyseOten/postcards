import { uploadGuestData, type UploadSummary } from '@postcards/data';
import { accountTables, localStores } from './repositories';

const running = new Map<string, Promise<UploadSummary>>();

/**
 * This device's data into the signed-in account, once (Phase 4 spec §5.2). The Ayarlar page and
 * the sync on every page both ask for it after a sign-in; they share one run, so a sign-in from
 * any page starts the sync without a visit to Ayarlar (2026-12-09).
 */
export function uploadToAccount(userId: string): Promise<UploadSummary> {
  const current = running.get(userId);
  if (current) return current;
  const tables = accountTables();
  if (!tables) return Promise.reject(new Error('no backend'));
  const run = uploadGuestData(userId, localStores, tables).finally(() => running.delete(userId));
  running.set(userId, run);
  return run;
}
