export class StagingSeedRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StagingSeedRefused';
  }
}

function looksLocal(url: string): boolean {
  return /localhost|127\.0\.0\.1|host\.docker\.internal/i.test(url);
}

function frontLooksLikeProduction(frontendUrl: string): boolean {
  return frontendUrl.split(',').some((part) => {
    const value = part.trim();
    if (!/luxtimee\.com/i.test(value)) return false;
    return !/staging/i.test(value);
  });
}

/**
 * Guardia del seed de staging. No abre conexiones.
 * ALLOW_LOCAL_DB=1 solo para pruebas locales / CI.
 * STAGING_CLOUDINARY_OK=1 omite la carpeta `staging` y está documentado como peligroso.
 */
export function assertStagingSeedAllowed(env: NodeJS.ProcessEnv): void {
  const appEnv = (env.APP_ENV || env.LUXTIMEE_ENV || '').trim();
  if (appEnv !== 'staging') {
    throw new StagingSeedRefused('APP_ENV o LUXTIMEE_ENV debe ser staging.');
  }
  if ((env.CONFIRM_STAGING_SEED || '').trim() !== 'SI') {
    throw new StagingSeedRefused('CONFIRM_STAGING_SEED=SI es obligatorio.');
  }

  const frontend = env.FRONTEND_URL ?? '';
  if (frontLooksLikeProduction(frontend)) {
    throw new StagingSeedRefused(
      'FRONTEND_URL parece producción (luxtimee.com sin staging).',
    );
  }
  if ((env.API_DOMAIN || '').trim() === 'api.luxtimee.com') {
    throw new StagingSeedRefused('API_DOMAIN es el de producción.');
  }

  const urlBlob = [
    env.DATABASE_URL,
    env.DIRECT_URL,
    env.FRONTEND_URL,
    env.GOOGLE_OAUTH_CALLBACK_URL,
    env.API_PUBLIC_URL,
  ]
    .filter(Boolean)
    .join('\n');
  if (urlBlob.includes('https://api.luxtimee.com')) {
    throw new StagingSeedRefused('Hay una URL de la API de producción.');
  }

  const folder = (env.CLOUDINARY_FOLDER || '').trim();
  const folderOk = /staging/i.test(folder);
  if (!folderOk && env.STAGING_CLOUDINARY_OK !== '1') {
    throw new StagingSeedRefused(
      'CLOUDINARY_FOLDER debe contener "staging" (o STAGING_CLOUDINARY_OK=1, peligroso y apagado por defecto).',
    );
  }

  const databaseUrl = (env.DATABASE_URL || '').trim();
  const directUrl = (env.DIRECT_URL || '').trim();
  if (!databaseUrl || !directUrl) {
    throw new StagingSeedRefused('DATABASE_URL y DIRECT_URL son obligatorias.');
  }
  if ((looksLocal(databaseUrl) || looksLocal(directUrl)) && env.ALLOW_LOCAL_DB !== '1') {
    throw new StagingSeedRefused(
      'La base parece local. Para pruebas: ALLOW_LOCAL_DB=1.',
    );
  }
}
