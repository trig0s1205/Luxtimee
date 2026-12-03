import { expandConfiguredOrigins, isOriginAllowed } from './cors-origin';

describe('isOriginAllowed', () => {
  const allowed = expandConfiguredOrigins(['https://staging.luxtimee.com']);

  it('en staging acepta un preview de Vercel', () => {
    expect(
      isOriginAllowed('https://luxtimee-abc123-team.vercel.app', {
        allowedOrigins: allowed,
        appEnv: 'staging',
      }),
    ).toBe(true);
    expect(
      isOriginAllowed('https://vercel.app', {
        allowedOrigins: allowed,
        appEnv: 'staging',
      }),
    ).toBe(true);
  });

  it('en producción rechaza un origen de Vercel aunque el host parezca staging', () => {
    expect(
      isOriginAllowed('https://luxtimee-abc123-team.vercel.app', {
        allowedOrigins: expandConfiguredOrigins(['https://www.luxtimee.com']),
        appEnv: 'production',
      }),
    ).toBe(false);
    expect(
      isOriginAllowed('https://luxtimee-abc123-team.vercel.app', {
        allowedOrigins: expandConfiguredOrigins(['https://www.luxtimee.com']),
      }),
    ).toBe(false);
  });

  it('sin APP_ENV conserva www y el origen vacío', () => {
    const prod = expandConfiguredOrigins(['https://www.luxtimee.com']);
    expect(isOriginAllowed('https://luxtimee.com', { allowedOrigins: prod })).toBe(true);
    expect(isOriginAllowed('https://www.luxtimee.com', { allowedOrigins: prod })).toBe(true);
    expect(isOriginAllowed(undefined, { allowedOrigins: prod })).toBe(true);
    expect(isOriginAllowed('https://evil.example', { allowedOrigins: prod })).toBe(false);
  });

  it('en staging no acepta http ni un sufijo falso', () => {
    expect(
      isOriginAllowed('http://foo.vercel.app', {
        allowedOrigins: allowed,
        appEnv: 'staging',
      }),
    ).toBe(false);
    expect(
      isOriginAllowed('https://vercel.app.evil.com', {
        allowedOrigins: allowed,
        appEnv: 'staging',
      }),
    ).toBe(false);
  });
});
