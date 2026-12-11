import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { checkDocumentFile, documentName, type TripDocument } from '@postcards/core';
import type { DocumentsRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../components/I18nProvider';
import { TripDocuments } from '../components/trips/TripDocuments';

const m = getMessages('tr');

/** An in-memory store with the same rules as the IndexedDB one. */
function fakeDocuments(available = true) {
  const meta = new Map<string, TripDocument>();
  const files = new Map<string, Blob>();
  let n = 0;
  const repo: DocumentsRepository = {
    available,
    list: async (tripId) => [...meta.values()].filter((d) => d.tripId === tripId),
    usage: async () => [...meta.values()].reduce((s, d) => s + d.size, 0),
    add: async (tripId, file) => {
      const inTrip = [...meta.values()].filter((d) => d.tripId === tripId).length;
      const check = checkDocumentFile(file, inTrip, await repo.usage());
      if (!check.ok) return check;
      const document = {
        id: `d${++n}`,
        tripId,
        name: documentName(file.name),
        type: check.type,
        size: file.size,
        addedAt: new Date(2026, 11, 9, 12, n).toISOString(),
      };
      meta.set(document.id, document);
      files.set(document.id, file.blob);
      return { ok: true, document };
    },
    file: async (id) => files.get(id),
    remove: async (id) => {
      const document = meta.get(id);
      const file = files.get(id);
      meta.delete(id);
      files.delete(id);
      return document && file ? { document, file } : undefined;
    },
    restore: async (document, file) => {
      meta.set(document.id, document);
      files.set(document.id, file);
    },
    keepOnly: async () => 0,
    clear: async () => {
      meta.clear();
      files.clear();
    },
  };
  return repo;
}

function renderCard(repository: DocumentsRepository, onRemoved = jest.fn()) {
  render(
    <I18nProvider locale="tr" messages={m}>
      <TripDocuments tripId="t1" repository={repository} onRemoved={onRemoved} />
    </I18nProvider>,
  );
}

const pick = (file: File) =>
  act(async () => {
    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [file] },
    });
  });

beforeAll(() => {
  Object.assign(URL, { createObjectURL: jest.fn(() => 'blob:x'), revokeObjectURL: jest.fn() });
});

describe('Belgeler on a trip (Phase 3.5 spec §5.4)', () => {
  it('adds a PDF and a photo, and says they stay on this device', async () => {
    renderCard(fakeDocuments());
    await act(async () => {});
    const card = screen.getByRole('region', { name: m.documents.title });
    expect(within(card).getByText(m.documents.empty)).toBeInTheDocument();
    await pick(new File(['%PDF'], 'e-Bilet TK 052.pdf', { type: 'application/pdf' }));
    await pick(new File(['jpg'], 'VJW QR.jpg', { type: 'image/jpeg' }));
    expect(
      within(card).getByRole('button', { name: 'e-Bilet TK 052.pdf belgesini aç' }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole('button', { name: 'VJW QR.jpg belgesini aç' }),
    ).toBeInTheDocument();
    // Said plainly (2026-12-10): not on other devices, and gone with this one.
    expect(within(card).getByText(/bu cihaz kaybolursa onlar da gider/)).toBeInTheDocument();
  });

  it('downloads a document from its own button, to keep a copy elsewhere', async () => {
    const repository = fakeDocuments();
    const file = jest.spyOn(repository, 'file');
    renderCard(repository);
    await act(async () => {});
    await pick(new File(['%PDF'], 'Otel.pdf', { type: 'application/pdf' }));
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    await act(async () => {
      // The row's ⋯ menu (2026-12-10 design): İndir and Sil.
      fireEvent.click(screen.getByRole('button', { name: 'Otel.pdf için seçenekler' }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.documents.download }));
    });
    expect(file).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it('refuses a file type it cannot keep, with a clear message', async () => {
    renderCard(fakeDocuments());
    await act(async () => {});
    await pick(new File(['x'], 'notlar.docx', { type: 'application/msword' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      '“notlar.docx” eklenemedi: yalnızca PDF, JPG, PNG ve HEIC.',
    );
  });

  it('opens a photo, deletes it and brings it back with undo', async () => {
    const onRemoved = jest.fn();
    const repo = fakeDocuments();
    renderCard(repo, onRemoved);
    await act(async () => {});
    await pick(new File(['jpg'], 'otel.jpg', { type: 'image/jpeg' }));
    fireEvent.click(screen.getByRole('button', { name: 'otel.jpg belgesini aç' }));
    const viewer = screen.getByRole('dialog', { name: 'otel.jpg' });
    expect(within(viewer).getByRole('img', { name: 'otel.jpg' })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(within(viewer).getByRole('button', { name: m.documents.remove }));
    });
    expect(screen.queryByRole('button', { name: 'otel.jpg belgesini aç' })).not.toBeInTheDocument();
    expect(onRemoved).toHaveBeenCalledWith('“otel.jpg” silindi.', expect.any(Function));
    await act(async () => {
      await (onRemoved.mock.calls[0] as [string, () => Promise<void>])[1]();
    });
    expect(screen.getByRole('button', { name: 'otel.jpg belgesini aç' })).toBeInTheDocument();
  });

  it('says so where the browser cannot keep documents', async () => {
    renderCard(fakeDocuments(false));
    await act(async () => {});
    expect(screen.getByText(m.documents.unavailable)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.documents.add })).not.toBeInTheDocument();
  });
});
