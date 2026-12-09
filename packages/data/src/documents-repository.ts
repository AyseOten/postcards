import {
  checkDocumentFile,
  documentName,
  type DocumentRefusal,
  type TripDocument,
} from '@postcards/core';

/**
 * Trip documents on this device only (Phase 3.5 spec §5.4, ADR-free: the spec decided it).
 * The files live in IndexedDB and are never synced, uploaded or put into a share. Two stores:
 * the small descriptions (listed often) and the files (read only when opened).
 */
export const DOCUMENTS_DB = 'postcards-documents';
const VERSION = 1;
const META = 'meta';
const FILES = 'files';

/** A picked file: the browser's File, or any Blob with a name. */
export interface PickedFile {
  name: string;
  type: string;
  size: number;
  /** The bytes; a File is itself a Blob. */
  blob: Blob;
}

export type AddResult =
  { ok: true; document: TripDocument } | { ok: false; reason: DocumentRefusal | 'unavailable' };

export interface DocumentsRepository {
  /** False where the browser has no IndexedDB (some private modes); the card then says so. */
  readonly available: boolean;
  /** A trip's documents, oldest first. */
  list(tripId: string): Promise<TripDocument[]>;
  /** Bytes used by all documents on this device. */
  usage(): Promise<number>;
  add(tripId: string, file: PickedFile, now?: Date): Promise<AddResult>;
  file(id: string): Promise<Blob | undefined>;
  /** Removes one document and returns it, so it can be brought back with undo. */
  remove(id: string): Promise<{ document: TripDocument; file: Blob } | undefined>;
  restore(document: TripDocument, file: Blob): Promise<void>;
  /** Removes the documents of trips that no longer exist; returns how many went. */
  keepOnly(tripIds: readonly string[]): Promise<number>;
  /** Everything (account deletion, "Bu cihazdaki verileri sil"). */
  clear(): Promise<void>;
}

/**
 * A file as stored: its bytes and type, not a Blob. Safari refuses Blobs in IndexedDB in private
 * and ephemeral sessions ("Error preparing Blob/File data"), but takes an ArrayBuffer everywhere.
 */
interface StoredFile {
  type: string;
  data: ArrayBuffer;
}

const toBlob = (stored: StoredFile | undefined) =>
  stored ? new Blob([stored.data], { type: stored.type }) : undefined;

/** Blob.arrayBuffer, with a FileReader fallback for older engines. */
function bytesOf(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file'));
    reader.readAsArrayBuffer(blob);
  });
}

const request = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error('IndexedDB request failed'));
  });

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });

export class IndexedDbDocumentsRepository implements DocumentsRepository {
  private db: Promise<IDBDatabase> | undefined;

  constructor(
    private readonly factory: () => IDBFactory | undefined = () =>
      typeof indexedDB === 'undefined' ? undefined : indexedDB,
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {}

  get available(): boolean {
    try {
      return Boolean(this.factory());
    } catch {
      return false;
    }
  }

  private open(): Promise<IDBDatabase> {
    if (!this.db) {
      const factory = this.factory();
      if (!factory) return Promise.reject(new Error('No IndexedDB'));
      const opening = factory.open(DOCUMENTS_DB, VERSION);
      opening.onupgradeneeded = () => {
        const db = opening.result;
        const meta = db.createObjectStore(META, { keyPath: 'id' });
        meta.createIndex('tripId', 'tripId');
        db.createObjectStore(FILES);
      };
      this.db = request(opening).catch((error: unknown) => {
        this.db = undefined;
        throw error;
      });
    }
    return this.db;
  }

  private async all(): Promise<TripDocument[]> {
    if (!this.available) return [];
    const db = await this.open();
    return request(db.transaction(META).objectStore(META).getAll() as IDBRequest<TripDocument[]>);
  }

  async list(tripId: string): Promise<TripDocument[]> {
    if (!this.available) return [];
    const db = await this.open();
    const found = await request(
      db.transaction(META).objectStore(META).index('tripId').getAll(tripId) as IDBRequest<
        TripDocument[]
      >,
    );
    return found.sort((a, b) => a.addedAt.localeCompare(b.addedAt) || a.id.localeCompare(b.id));
  }

  async usage(): Promise<number> {
    return (await this.all()).reduce((sum, d) => sum + d.size, 0);
  }

  async add(tripId: string, file: PickedFile, now = new Date()): Promise<AddResult> {
    if (!this.available) return { ok: false, reason: 'unavailable' };
    const [inTrip, used] = await Promise.all([this.list(tripId), this.usage()]);
    const check = checkDocumentFile(file, inTrip.length, used);
    if (!check.ok) return check;
    const document: TripDocument = {
      id: this.newId(),
      tripId,
      name: documentName(file.name),
      type: check.type,
      size: file.size,
      addedAt: now.toISOString(),
    };
    await this.restore(document, file.blob);
    return { ok: true, document };
  }

  async file(id: string): Promise<Blob | undefined> {
    if (!this.available) return undefined;
    const db = await this.open();
    return toBlob(
      await request(
        db.transaction(FILES).objectStore(FILES).get(id) as IDBRequest<StoredFile | undefined>,
      ),
    );
  }

  async remove(id: string): Promise<{ document: TripDocument; file: Blob } | undefined> {
    if (!this.available) return undefined;
    const db = await this.open();
    const tx = db.transaction([META, FILES], 'readwrite');
    const document = await request(
      tx.objectStore(META).get(id) as IDBRequest<TripDocument | undefined>,
    );
    const file = toBlob(
      await request(tx.objectStore(FILES).get(id) as IDBRequest<StoredFile | undefined>),
    );
    tx.objectStore(META).delete(id);
    tx.objectStore(FILES).delete(id);
    await done(tx);
    return document && file ? { document, file } : undefined;
  }

  async restore(document: TripDocument, file: Blob): Promise<void> {
    // Read the bytes before the transaction: an IndexedDB transaction closes at the first await
    // that is not one of its own requests.
    const stored: StoredFile = { type: file.type || document.type, data: await bytesOf(file) };
    const db = await this.open();
    const tx = db.transaction([META, FILES], 'readwrite');
    // Both or neither: one transaction, so a description never points at a missing file.
    tx.objectStore(META).put(document);
    tx.objectStore(FILES).put(stored, document.id);
    await done(tx);
  }

  async keepOnly(tripIds: readonly string[]): Promise<number> {
    const keep = new Set(tripIds);
    const orphans = (await this.all()).filter((d) => !keep.has(d.tripId));
    if (orphans.length === 0) return 0;
    const db = await this.open();
    const tx = db.transaction([META, FILES], 'readwrite');
    for (const d of orphans) {
      tx.objectStore(META).delete(d.id);
      tx.objectStore(FILES).delete(d.id);
    }
    await done(tx);
    return orphans.length;
  }

  async clear(): Promise<void> {
    if (!this.available) return;
    const db = await this.open();
    const tx = db.transaction([META, FILES], 'readwrite');
    tx.objectStore(META).clear();
    tx.objectStore(FILES).clear();
    await done(tx);
  }
}
