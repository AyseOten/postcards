import { Directory, File, Paths } from 'expo-file-system';
import { newId } from '@postcards/app';
import {
  checkDocumentFile,
  documentName,
  type DocumentRefusal,
  type TripDocument,
} from '@postcards/core';
import type { KeyValueStorage } from '@postcards/data';

/** The descriptions of this phone's documents; the files sit in the app's document folder. */
export const PHONE_DOCUMENTS_KEY = 'postcards.documents.v1';

/** A file picked from the camera, the photos or the files app. */
export interface PickedPhoneFile {
  uri: string;
  name: string;
  type: string;
  size: number;
}

export type PhoneAddResult =
  { ok: true; document: TripDocument } | { ok: false; reason: DocumentRefusal | 'unavailable' };

/**
 * Trip documents on the phone (Phase 3.5 spec §5.4, Phase 6 spec §5): the same rules as the
 * web's IndexedDB store (`checkDocumentFile`, 10 MB, 30 per trip, 200 MB in all), with the files
 * copied into the app's own document folder. Never synced, uploaded or shared.
 */
export class PhoneDocumentsRepository {
  constructor(
    private readonly getStorage: () => KeyValueStorage | undefined,
    private readonly folder: () => Directory = () =>
      new Directory(Paths.document, 'trip-documents'),
  ) {}

  private read(): TripDocument[] {
    try {
      const raw = this.getStorage()?.getItem(PHONE_DOCUMENTS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as TripDocument[]) : [];
    } catch {
      return [];
    }
  }

  private write(documents: readonly TripDocument[]): void {
    this.getStorage()?.setItem(PHONE_DOCUMENTS_KEY, JSON.stringify(documents));
  }

  private fileOf(id: string): File {
    return new File(this.folder(), id);
  }

  async list(tripId: string): Promise<TripDocument[]> {
    return this.read()
      .filter((d) => d.tripId === tripId)
      .sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  }

  async usage(): Promise<number> {
    return this.read().reduce((sum, d) => sum + d.size, 0);
  }

  async add(tripId: string, picked: PickedPhoneFile, now = new Date()): Promise<PhoneAddResult> {
    const all = this.read();
    const check = checkDocumentFile(
      picked,
      all.filter((d) => d.tripId === tripId).length,
      all.reduce((sum, d) => sum + d.size, 0),
    );
    if (!check.ok) return check;
    const document: TripDocument = {
      id: newId(),
      tripId,
      name: documentName(picked.name),
      type: check.type,
      size: picked.size,
      addedAt: now.toISOString(),
    };
    try {
      const folder = this.folder();
      if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
      await new File(picked.uri).copy(this.fileOf(document.id));
    } catch {
      return { ok: false, reason: 'unavailable' };
    }
    this.write([...all, document]);
    return { ok: true, document };
  }

  /** The stored file, to preview (iOS Quick Look, Android viewer) or show as an image. */
  uri(id: string): string | undefined {
    const file = this.fileOf(id);
    return file.exists ? file.uri : undefined;
  }

  /**
   * Removes the description only; the file stays until `purge`, so undo can bring it back.
   * Returns the description for undo.
   */
  async remove(id: string): Promise<TripDocument | undefined> {
    const all = this.read();
    const document = all.find((d) => d.id === id);
    if (!document) return undefined;
    this.write(all.filter((d) => d.id !== id));
    return document;
  }

  async restore(document: TripDocument): Promise<void> {
    this.write([...this.read().filter((d) => d.id !== document.id), document]);
  }

  /** Deletes files no description points to (after undo has passed, or deleted trips). */
  async purge(keepTripIds: readonly string[]): Promise<number> {
    const keep = new Set(keepTripIds);
    const all = this.read();
    const kept = all.filter((d) => keep.has(d.tripId));
    if (kept.length !== all.length) this.write(kept);
    const ids = new Set(kept.map((d) => d.id));
    let removed = 0;
    try {
      const folder = this.folder();
      if (!folder.exists) return 0;
      for (const item of folder.list()) {
        const name = item.uri.split('/').filter(Boolean).pop() ?? '';
        if (item instanceof File && !ids.has(name)) {
          item.delete();
          removed += 1;
        }
      }
    } catch {
      // A file that cannot be removed now is tried again next time.
    }
    return removed;
  }
}
