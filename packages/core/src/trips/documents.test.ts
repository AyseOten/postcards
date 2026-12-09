import {
  checkDocumentFile,
  DOCUMENT_MAX_BYTES,
  DOCUMENT_NAME_MAX_LENGTH,
  DOCUMENTS_MAX_BYTES,
  DOCUMENTS_PER_TRIP,
  documentName,
  documentType,
} from './documents';

const pdf = (size = 1000) => ({ name: 'bilet.pdf', type: 'application/pdf', size });

describe('trip documents (Phase 3.5 spec §5.4)', () => {
  it('knows PDF, JPG, PNG and HEIC, also by extension when the browser gives no type', () => {
    expect(documentType({ name: 'a.pdf', type: 'application/pdf' })).toBe('application/pdf');
    expect(documentType({ name: 'IMG_1.HEIC', type: '' })).toBe('image/heic');
    expect(documentType({ name: 'qr.jpg', type: 'application/octet-stream' })).toBe('image/jpeg');
    expect(documentType({ name: 'a.docx', type: 'application/msword' })).toBeUndefined();
    // A declared type is trusted over the extension.
    expect(documentType({ name: 'a.pdf', type: 'text/html' })).toBeUndefined();
  });

  it('accepts a file within every limit', () => {
    expect(checkDocumentFile(pdf(), 0, 0)).toEqual({ ok: true, type: 'application/pdf' });
    expect(checkDocumentFile(pdf(DOCUMENT_MAX_BYTES), DOCUMENTS_PER_TRIP - 1, 0).ok).toBe(true);
  });

  it('refuses with the first reason the user can fix', () => {
    expect(checkDocumentFile({ name: 'a.zip', type: 'application/zip', size: 1 }, 0, 0)).toEqual({
      ok: false,
      reason: 'type',
    });
    expect(checkDocumentFile(pdf(0), 0, 0)).toEqual({ ok: false, reason: 'empty' });
    expect(checkDocumentFile(pdf(DOCUMENT_MAX_BYTES + 1), 0, 0)).toEqual({
      ok: false,
      reason: 'tooBig',
    });
    expect(checkDocumentFile(pdf(), DOCUMENTS_PER_TRIP, 0)).toEqual({
      ok: false,
      reason: 'tripFull',
    });
    expect(checkDocumentFile(pdf(2), 0, DOCUMENTS_MAX_BYTES - 1)).toEqual({
      ok: false,
      reason: 'deviceFull',
    });
  });

  it('keeps names on one line and short, with their extension', () => {
    expect(documentName('  Otel\nonayı.pdf ')).toBe('Otel onayı.pdf');
    expect(documentName('')).toBe('document');
    const long = documentName(`${'a'.repeat(300)}.pdf`);
    expect([...long]).toHaveLength(DOCUMENT_NAME_MAX_LENGTH);
    expect(long.endsWith('….pdf')).toBe(true);
  });
});
