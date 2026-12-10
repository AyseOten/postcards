import { PhoneDocumentsRepository } from './documents';

const fs = jest.requireMock('expo-file-system') as { __files: Map<string, string> };

function repo() {
  const items = new Map<string, string>();
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
  return new PhoneDocumentsRepository(() => storage);
}

describe('PhoneDocumentsRepository (spec 3.5 §5.4 on the phone)', () => {
  beforeEach(() => {
    fs.__files.clear();
    fs.__files.set('file://picked/a.jpg', 'jpg');
  });

  it('keeps the web rules, copies the file in, and frees it only after undo has passed', async () => {
    const documents = repo();
    const added = await documents.add('t1', {
      uri: 'file://picked/a.jpg',
      name: 'qr.jpg',
      type: 'image/jpeg',
      size: 10,
    });
    if (!added.ok) throw new Error(added.reason);
    expect(documents.uri(added.document.id)).toBeDefined();
    expect(
      await documents.add('t1', { uri: 'x', name: 'x.zip', type: 'application/zip', size: 10 }),
    ).toEqual({
      ok: false,
      reason: 'type',
    });

    const removed = await documents.remove(added.document.id);
    expect(await documents.list('t1')).toEqual([]);
    // Undo: the file was not deleted yet.
    if (removed) await documents.restore(removed);
    expect((await documents.list('t1')).map((d) => d.name)).toEqual(['qr.jpg']);

    // The trip is gone: its documents and files go.
    expect(await documents.purge([])).toBe(1);
    expect(await documents.list('t1')).toEqual([]);
    expect(documents.uri(added.document.id)).toBeUndefined();
  });
});
