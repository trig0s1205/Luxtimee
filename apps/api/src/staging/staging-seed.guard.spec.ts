import { assertStagingSeedAllowed, StagingSeedRefused } from './staging-seed.guard';

function base(over: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    APP_ENV: 'staging',
    CONFIRM_STAGING_SEED: 'SI',
    FRONTEND_URL: 'https://luxtimee-preview.vercel.app',
    API_DOMAIN: 'staging-api.luxtimee.com',
    CLOUDINARY_FOLDER: 'luxtimee/staging/watches',
    DATABASE_URL: 'postgresql://u:p@db.example:6543/postgres?pgbouncer=true',
    DIRECT_URL: 'postgresql://u:p@db.example:5432/postgres',
    ...over,
  };
}

describe('assertStagingSeedAllowed', () => {
  it('acepta un entorno de staging falso', () => {
    expect(() => assertStagingSeedAllowed(base())).not.toThrow();
  });

  it('acepta LUXTIMEE_ENV=staging', () => {
    const env = base();
    delete env.APP_ENV;
    env.LUXTIMEE_ENV = 'staging';
    expect(() => assertStagingSeedAllowed(env)).not.toThrow();
  });

  it('rechaza sin APP_ENV staging o sin confirmación', () => {
    expect(() => assertStagingSeedAllowed(base({ APP_ENV: 'production' }))).toThrow(StagingSeedRefused);
    expect(() => assertStagingSeedAllowed(base({ CONFIRM_STAGING_SEED: '' }))).toThrow(StagingSeedRefused);
  });

  it('rechaza el frente y el dominio de producción', () => {
    expect(() => assertStagingSeedAllowed(base({ FRONTEND_URL: 'https://www.luxtimee.com' }))).toThrow(
      /producción/,
    );
    expect(() => assertStagingSeedAllowed(base({ FRONTEND_URL: 'https://luxtimee.com' }))).toThrow(
      /producción/,
    );
    expect(() =>
      assertStagingSeedAllowed(base({ FRONTEND_URL: 'https://staging.luxtimee.com' })),
    ).not.toThrow();
    expect(() => assertStagingSeedAllowed(base({ API_DOMAIN: 'api.luxtimee.com' }))).toThrow(
      /producción/,
    );
    expect(() =>
      assertStagingSeedAllowed(
        base({ GOOGLE_OAUTH_CALLBACK_URL: 'https://api.luxtimee.com/api/v1/auth/google/callback' }),
      ),
    ).toThrow(/producción/);
  });

  it('rechaza carpeta Cloudinary de producción y la base local', () => {
    expect(() => assertStagingSeedAllowed(base({ CLOUDINARY_FOLDER: 'luxtime/watches' }))).toThrow(
      /staging/,
    );
    expect(() => assertStagingSeedAllowed(base({ CLOUDINARY_FOLDER: 'LUXTIMEE/watches' }))).toThrow(
      /staging/,
    );
    expect(() =>
      assertStagingSeedAllowed(base({ CLOUDINARY_FOLDER: 'luxtime/watches', STAGING_CLOUDINARY_OK: '1' })),
    ).not.toThrow();
    expect(() =>
      assertStagingSeedAllowed(base({ DATABASE_URL: '', DIRECT_URL: '' })),
    ).toThrow(/obligatorias/);
    expect(() =>
      assertStagingSeedAllowed(
        base({ DIRECT_URL: 'postgresql://u:p@127.0.0.1:5432/postgres' }),
      ),
    ).toThrow(/local/);
    expect(() =>
      assertStagingSeedAllowed(
        base({
          DIRECT_URL: 'postgresql://u:p@127.0.0.1:5432/postgres',
          DATABASE_URL: 'postgresql://u:p@localhost:5432/postgres',
          ALLOW_LOCAL_DB: '1',
        }),
      ),
    ).not.toThrow();
  });
});
