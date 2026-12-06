import { render, screen } from '@testing-library/react';
import { getMessages } from '@postcards/i18n';
import Loading from '../app/[lang]/loading';
import { LoadingMark } from '../components/loading/LoadingMark';
import { TravelStats } from '../components/map/TravelStats';

const m = getMessages('tr');

describe('Loading animations (SPEC.md §5.10)', () => {
  it.each(['plane', 'globe', 'stamp'] as const)(
    'a %s animation is announced in words, never a bare spinner',
    (kind) => {
      render(<LoadingMark kind={kind} label="Bekle" />);
      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('Bekle');
      expect(status).toHaveAttribute('data-kind', kind);
    },
  );

  it('appears only after a delay, so fast loads show nothing', () => {
    render(<LoadingMark kind="plane" label="Bekle" delay={300} />);
    expect(screen.getByRole('status')).toHaveStyle({ animationDelay: '300ms' });
  });

  it('shows a plane with "Yükleniyor…" between pages', () => {
    render(<Loading />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('data-kind', 'plane');
    expect(status).toHaveTextContent(m.loading.page);
  });

  it('keeps the numbers hidden until the stored marks are read, without a share button', () => {
    const marks = [
      { countryCode: 'TR', status: 'visited' as const, createdAt: '2024-01-01T00:00:00.000Z' },
    ];
    const { rerender } = render(<TravelStats marks={[]} loaded={false} onShare={() => {}} />);
    const summary = screen.getByRole('region', { name: m.stats.label });
    expect(summary).toHaveAttribute('aria-busy', 'true');
    expect(summary).toHaveAttribute('data-pending');
    rerender(<TravelStats marks={marks} loaded onShare={() => {}} />);
    expect(summary).not.toHaveAttribute('data-pending');
    expect(screen.getByRole('button', { name: m.share.open })).toBeInTheDocument();
  });
});
