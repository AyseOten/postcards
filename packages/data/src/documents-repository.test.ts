import { IDBFactory as FakeIDBFactory } from 'fake-indexeddb';
import { DOCUMENT_MAX_BYTES, DOCUMENTS_PER_TRIP } from '@postcards/core';
import { IndexedDbDocumentsRepository, type PickedFile } from './documents-repository';

let n = 0;
const repo = (factory: IDBFactory | null = new FakeIDBFactory()) =>
  new IndexedDbDocumentsRepository(
    () => factory ?? undefined,
    () => `d${++n}`,
  );
const pdf = (text = 'PDF', name = 'bilet.pdf'): PickedFile => {
  const blob = new Blob([text], { type: 'application/pdf' });
  return { name, type: blob.type, size: blob.size, blob };
};
const at = (minute: number) => new Date(Date.UTC(2026, 11, 9, 12, minute));

describe('IndexedDbDocumentsRepository (Phase 3.5 spec §5.4)', () => {
  it('adds a file to a trip, lists it and gives the bytes back', async () => {
    const documents = repo();
    const added = await documents.add('trip-1', pdf('hello'), at(0));
    expect(added).toEqual({
      ok: true,
      document: {
        id: expect.any(String),
        tripId: 'trip-1',
        name: 'bilet.pdf',
        type: 'application/pdf',
        size: 5,
        addedAt: at(0).toISOString(),
      },
    });
    if (!added.ok) throw new Error('not added');
    expect(await documents.list('trip-1')).toEqual([added.document]);
    expect(await documents.list('trip-2')).toEqual([]);
    expect(await (await documents.file(added.document.id))?.text()).toBe('hello');
    expect(await documents.usage()).toBe(5);
  });

  it('lists a trip’s documents oldest first', async () => {
    const documents = repo();
    await documents.add('t', pdf('b', 'b.pdf'), at(2));
    await documents.add('t', pdf('a', 'a.pdf'), at(1));
    expect((await documents.list('t')).map((d) => d.name)).toEqual(['a.pdf', 'b.pdf']);
  });

  it('refuses files beyond the limits and keeps nothing of them', async () => {
    const documents = repo();
    const big = new Blob([new Uint8Array(DOCUMENT_MAX_BYTES + 1)], { type: 'application/pdf' });
    expect(
      await documents.add('t', { name: 'big.pdf', type: big.type, size: big.size, blob: big }),
    ).toEqual({ ok: false, reason: 'tooBig' });
    const zip = new Blob(['x'], { type: 'application/zip' });
    expect(
      await documents.add('t', { name: 'a.zip', type: zip.type, size: zip.size, blob: zip }),
    ).toEqual({ ok: false, reason: 'type' });
    for (let i = 0; i < DOCUMENTS_PER_TRIP; i++) await documents.add('t', pdf(), at(i));
    expect(await documents.add('t', pdf())).toEqual({ ok: false, reason: 'tripFull' });
    expect(await documents.list('t')).toHaveLength(DOCUMENTS_PER_TRIP);
  });

  it('removes a document and brings it back with undo', async () => {
    const documents = repo();
    const added = await documents.add('t', pdf('voucher'));
    if (!added.ok) throw new Error('not added');
    const removed = await documents.remove(added.document.id);
    expect(await documents.list('t')).toEqual([]);
    expect(await documents.file(added.document.id)).toBeUndefined();
    if (!removed) throw new Error('not removed');
    await documents.restore(removed.document, removed.file);
    expect(await documents.list('t')).toEqual([added.document]);
    expect(await (await documents.file(added.document.id))?.text()).toBe('voucher');
  });

  it('drops documents of deleted trips, and clears everything', async () => {
    const documents = repo();
    await documents.add('kept', pdf());
    await documents.add('gone', pdf());
    expect(await documents.keepOnly(['kept'])).toBe(1);
    expect(await documents.list('gone')).toEqual([]);
    expect(await documents.list('kept')).toHaveLength(1);
    await documents.clear();
    expect(await documents.usage()).toBe(0);
  });

  it('says it is unavailable where the browser has no IndexedDB', async () => {
    const documents = repo(null);
    expect(documents.available).toBe(false);
    expect(await documents.add('t', pdf())).toEqual({ ok: false, reason: 'unavailable' });
    expect(await documents.list('t')).toEqual([]);
  });
});
