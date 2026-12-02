import { createHash } from 'crypto';
import { WHOLESALE_TOKEN_MIN_LENGTH } from '@luxtime/shared';
import {
  generateWholesaleToken,
  hashWholesaleToken,
  readWholesaleAccessToken,
} from './wholesale-token';

describe('wholesale token', () => {
  it('es sha256 hex utf8 y no conserva el token', () => {
    const token = 'abc123enlace';
    const hash = hashWholesaleToken(token);
    expect(hash).toBe(createHash('sha256').update(token, 'utf8').digest('hex'));
    expect(hash).not.toBe(token);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('genera un token url-safe de al menos 32 caracteres', () => {
    const token = generateWholesaleToken();
    expect(token.length).toBeGreaterThanOrEqual(WHOLESALE_TOKEN_MIN_LENGTH);
    expect(token).toMatch(/^[a-f0-9]+$/);
  });

  it('el guard lee solo el header y ignora la cookie', () => {
    const token = 'a'.repeat(WHOLESALE_TOKEN_MIN_LENGTH);
    expect(
      readWholesaleAccessToken({
        headers: { 'x-wholesale-token': token },
        cookies: { LUXTIMEE_wholesale_token: 'cookie-vieja-no-vale' },
      } as never),
    ).toBe(token);
    expect(
      readWholesaleAccessToken({
        headers: {},
        cookies: { LUXTIMEE_wholesale_token: token },
      } as never),
    ).toBeUndefined();
    expect(
      readWholesaleAccessToken({
        headers: { 'x-wholesale-token': 'corto' },
      }),
    ).toBeUndefined();
    expect(
      readWholesaleAccessToken({
        headers: { 'x-wholesale-token': `${'b'.repeat(40)}?` },
      }),
    ).toBeUndefined();
  });
});
