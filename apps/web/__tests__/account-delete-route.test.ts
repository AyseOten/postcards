/** @jest-environment node */
const getUser = jest.fn();
const deleteUser = jest.fn();
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({ auth: { getUser, admin: { deleteUser } } })),
}));

import { createClient } from '@supabase/supabase-js';
import { POST } from '../app/api/account/delete/route';

const call = (headers: Record<string, string> = {}) =>
  POST(new Request('http://x/api/account/delete', { method: 'POST', headers }));

describe('deleting an account on the server (Phase 4 spec §5.2)', () => {
  const env = process.env;
  beforeEach(() => {
    process.env = {
      ...env,
      NEXT_PUBLIC_SUPABASE_URL: 'https://project.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-key-for-tests',
    };
    getUser.mockReset();
    deleteUser.mockReset();
  });
  afterAll(() => {
    process.env = env;
  });

  it('removes the account the access token belongs to', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    deleteUser.mockResolvedValue({ error: null });
    const response = await call({ authorization: 'Bearer token-1' });
    expect(response.status).toBe(204);
    expect(getUser).toHaveBeenCalledWith('token-1');
    expect(deleteUser).toHaveBeenCalledWith('u1');
    // The service key is used on the server only, without a stored session.
    expect(createClient).toHaveBeenCalledWith(
      'https://project.supabase.co',
      'service-key-for-tests',
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  });

  it('refuses a request without a valid session, and deletes nothing', async () => {
    expect((await call()).status).toBe(401);
    getUser.mockResolvedValue({ data: { user: null }, error: new Error('invalid JWT') });
    expect((await call({ authorization: 'Bearer forged' })).status).toBe(401);
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('is unavailable without the server keys', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect((await call({ authorization: 'Bearer token-1' })).status).toBe(503);
    expect(getUser).not.toHaveBeenCalled();
  });
});
