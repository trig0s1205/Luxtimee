import { firstHttpOrigin, resolvePublicWebOrigin } from './public-origin';

function env(values: Record<string, string | undefined>) {
  return { get: (key: string) => values[key] };
}

describe('firstHttpOrigin', () => {
  it('toma el primer origen http(s), recorta espacios y descarta el slash final', () => {
    expect(
      firstHttpOrigin(' https://www.luxtimee.com/ , https://luxtimee.com '),
    ).toBe('https://www.luxtimee.com');
  });

  it('ignora entradas vacías o sin esquema http(s)', () => {
    expect(firstHttpOrigin(', , ftp://files.test, javascript:alert(1), https://luxtimee.com/')).toBe(
      'https://luxtimee.com',
    );
  });

  it('no deja coma ni ruta en el origen', () => {
    const origin = firstHttpOrigin(
      'https://www.luxtimee.com,https://luxtimee.com/mayoristas',
    );
    expect(origin).toBe('https://www.luxtimee.com');
    expect(origin).not.toContain(',');
  });

  it('devuelve null si no hay ningún origen válido', () => {
    expect(firstHttpOrigin('  , no-es-url ')).toBeNull();
    expect(firstHttpOrigin(undefined)).toBeNull();
  });
});

describe('resolvePublicWebOrigin', () => {
  it('prefiere PUBLIC_WEB_URL aunque FRONTEND_URL sea una lista', () => {
    expect(
      resolvePublicWebOrigin(
        env({
          PUBLIC_WEB_URL: 'https://www.luxtimee.com/',
          FRONTEND_URL: 'https://otro.test,https://luxtimee.com',
        }),
      ),
    ).toBe('https://www.luxtimee.com');
  });

  it('usa PUBLIC_SITE_URL si no hay PUBLIC_WEB_URL', () => {
    expect(
      resolvePublicWebOrigin(
        env({ PUBLIC_SITE_URL: 'https://luxtimee.com/', FRONTEND_URL: 'https://a.test,https://b.test' }),
      ),
    ).toBe('https://luxtimee.com');
  });

  it('si no hay variable dedicada, parsea FRONTEND_URL', () => {
    expect(
      resolvePublicWebOrigin(
        env({ FRONTEND_URL: 'https://www.luxtimee.com,https://luxtimee.com' }),
      ),
    ).toBe('https://www.luxtimee.com');
  });

  it('cae al fallback local', () => {
    expect(resolvePublicWebOrigin(env({}))).toBe('http://localhost:3000');
  });
});
