import { render, screen } from '@testing-library/react';
import { BRAND } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import Home from '../app/[lang]/page';

jest.mock('next/navigation', () => ({
  usePathname: () => '/tr',
  notFound: () => {
    throw new Error('notFound');
  },
}));

const params = (lang: string) => Promise.resolve({ lang });

describe('Home', () => {
  it('opens on the map (SPEC.md §2)', async () => {
    const messages = getMessages('tr');
    render(await Home({ params: params('tr') }));

    expect(screen.getByRole('heading', { level: 1, name: BRAND.name })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: messages.map.label })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: messages.map.legend })).toBeInTheDocument();
  });

  it('names countries in the page language', async () => {
    const { container } = render(await Home({ params: params('en') }));
    expect(container.querySelector('[data-code="JP"] title')?.textContent).toBe('Japan');
    expect(screen.getByRole('group', { name: getMessages('en').map.label })).toBeInTheDocument();
  });

  it('rejects an unknown language', async () => {
    await expect(Home({ params: params('xx') })).rejects.toThrow('notFound');
  });
});
