/**
 * Trip documents (Phase 3.5 spec §4, §5.4): tickets, vouchers and QR screenshots kept on the
 * device only, never synced. These are the rules; the storage lives in packages/data.
 */

/** The file types a document may have. HEIC is kept but not previewed (browsers cannot show it). */
export const DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/heic',
  'image/heif',
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const DOCUMENTS_PER_TRIP = 30;
export const DOCUMENTS_MAX_BYTES = 200 * 1024 * 1024;
export const DOCUMENT_NAME_MAX_LENGTH = 120;

/** What is stored next to the file. */
export interface TripDocument {
  id: string;
  tripId: string;
  name: string;
  type: DocumentType;
  /** Bytes. */
  size: number;
  /** ISO time. */
  addedAt: string;
}

export type DocumentRefusal = 'type' | 'tooBig' | 'tripFull' | 'deviceFull' | 'empty';

/** File extensions some browsers report instead of a type (HEIC from an iPhone often comes
    without one). */
const BY_EXTENSION: Record<string, DocumentType> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
};

/** The document type of a picked file, from its type or else its extension. */
export function documentType(file: { name: string; type: string }): DocumentType | undefined {
  const type = file.type.toLowerCase();
  const known = DOCUMENT_TYPES.find((t) => t === type);
  if (known) return known;
  const extension = file.name.toLowerCase().split('.').pop() ?? '';
  return type === '' || type === 'application/octet-stream' ? BY_EXTENSION[extension] : undefined;
}

/**
 * Whether a picked file may be added to a trip that already has `inTrip` documents, with
 * `usedBytes` taken on the device. The first reason wins, in the order the user can fix them.
 */
export function checkDocumentFile(
  file: { name: string; type: string; size: number },
  inTrip: number,
  usedBytes: number,
): { ok: true; type: DocumentType } | { ok: false; reason: DocumentRefusal } {
  const type = documentType(file);
  if (!type) return { ok: false, reason: 'type' };
  if (file.size <= 0) return { ok: false, reason: 'empty' };
  if (file.size > DOCUMENT_MAX_BYTES) return { ok: false, reason: 'tooBig' };
  if (inTrip >= DOCUMENTS_PER_TRIP) return { ok: false, reason: 'tripFull' };
  if (usedBytes + file.size > DOCUMENTS_MAX_BYTES) return { ok: false, reason: 'deviceFull' };
  return { ok: true, type };
}

/** A file name kept short and on one line; the extension stays. */
export function documentName(name: string): string {
  const clean =
    name
      // Control characters (line breaks, tabs, NUL) become spaces.
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'document';
  const chars = [...clean];
  if (chars.length <= DOCUMENT_NAME_MAX_LENGTH) return clean;
  const dot = clean.lastIndexOf('.');
  const extension = dot > 0 && clean.length - dot <= 6 ? clean.slice(dot) : '';
  return (
    chars.slice(0, DOCUMENT_NAME_MAX_LENGTH - [...extension].length - 1).join('') + '…' + extension
  );
}
