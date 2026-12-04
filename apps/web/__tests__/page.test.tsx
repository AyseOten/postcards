import { render, screen } from '@testing-library/react';
import { getMessages } from '@postcards/i18n';
import Home from '../app/page';

describe('Home', () => {
  it('opens on the map (SPEC.md §2)', () => {
    const messages = getMessages('tr');
    render(<Home />);

    expect(screen.getByRole('heading', { level: 1, name: messages.app.name })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: messages.map.label })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: messages.map.legend })).toBeInTheDocument();
  });
});
