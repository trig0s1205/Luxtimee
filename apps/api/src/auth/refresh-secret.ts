export function assertProductionRefreshSecret(input: {
  nodeEnv?: string;
  jwtSecret?: string;
  jwtRefreshSecret?: string;
}): void {
  if (input.nodeEnv !== 'production') return;
  const refresh = input.jwtRefreshSecret?.trim() ?? '';
  const access = input.jwtSecret?.trim() ?? '';
  if (!refresh) {
    throw new Error(
      'JWT_REFRESH_SECRET es obligatorio en producción. La API no arranca sin él.',
    );
  }
  if (refresh === access) {
    throw new Error(
      'JWT_REFRESH_SECRET debe ser distinto de JWT_SECRET. La API no arranca.',
    );
  }
}

export function requireRefreshSecret(input: {
  nodeEnv?: string;
  jwtSecret?: string;
  jwtRefreshSecret?: string;
}): string {
  assertProductionRefreshSecret(input);
  const refresh = input.jwtRefreshSecret?.trim() ?? '';
  if (!refresh) {
    throw new Error('JWT_REFRESH_SECRET no está configurado');
  }
  return refresh;
}

export function productionFrontendMisconfigWarning(
  nodeEnv: string | undefined,
  frontendUrl: string | undefined,
): string | null {
  if (nodeEnv === 'production') return null;
  if (!(frontendUrl ?? '').toLowerCase().includes('luxtimee.com')) return null;
  return 'ADVERTENCIA: NODE_ENV no es "production" pero FRONTEND_URL contiene luxtimee.com. Este proceso parece el servidor real mal configurado (CORS abierto y el cron puede correr sin secreto).';
}
