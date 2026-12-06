import { fireEvent, render } from '@testing-library/react';
import { Flag } from '../components/Flag';

describe('Flag (ADR 0019)', () => {
  it('loads the SVG flag for a code', () => {
    const { container } = render(<Flag code="TR" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/flags/tr.svg');
  });

  it('shows the two-letter code instead of an empty box when the file is missing', () => {
    const { container } = render(<Flag code="FR" />);
    fireEvent.error(container.querySelector('img') as HTMLImageElement);
    expect(container.querySelector('img')).toBeNull();
    expect(container).toHaveTextContent('FR');
  });
});
