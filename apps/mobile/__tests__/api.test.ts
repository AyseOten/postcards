import { siteUrl } from '@postcards/core';
import { apiUrl } from '../src/api';

describe('the web API address on the phone (2026-12-11)', () => {
  it('uses the web app on the Metro computer in development', () => {
    expect(apiUrl('/api/rates', '192.168.1.20:8081')).toBe('http://192.168.1.20:3000/api/rates');
  });

  it('uses the public domain when there is no Metro host', () => {
    expect(apiUrl('/api/rates', undefined)).toBe(siteUrl('/api/rates'));
  });
});
