import {
  assertProductionRefreshSecret,
  productionFrontendMisconfigWarning,
  requireRefreshSecret,
} from './refresh-secret';

describe('refresh secret', () => {
  it('en producción falta el secreto', () => {
    expect(() =>
      assertProductionRefreshSecret({
        nodeEnv: 'production',
        jwtSecret: 'access',
        jwtRefreshSecret: '  ',
      }),
    ).toThrow(/JWT_REFRESH_SECRET es obligatorio/);
  });

  it('en producción no puede ser igual a JWT_SECRET', () => {
    expect(() =>
      assertProductionRefreshSecret({
        nodeEnv: 'production',
        jwtSecret: 'mismo',
        jwtRefreshSecret: 'mismo',
      }),
    ).toThrow(/distinto de JWT_SECRET/);
  });

  it('fuera de producción no arranca el chequeo', () => {
    expect(() =>
      assertProductionRefreshSecret({
        nodeEnv: 'development',
        jwtSecret: 'access',
      }),
    ).not.toThrow();
  });

  it('sin fallback a JWT_SECRET', () => {
    expect(() =>
      requireRefreshSecret({
        nodeEnv: 'development',
        jwtSecret: 'access',
        jwtRefreshSecret: '',
      }),
    ).toThrow(/no está configurado/);
    expect(
      requireRefreshSecret({
        nodeEnv: 'production',
        jwtSecret: 'access',
        jwtRefreshSecret: 'otro',
      }),
    ).toBe('otro');
  });

  it('avisa si el front real no está en production', () => {
    expect(
      productionFrontendMisconfigWarning(
        'development',
        'https://www.luxtimee.com,https://luxtimee.com',
      ),
    ).toMatch(/NODE_ENV/);
    expect(
      productionFrontendMisconfigWarning('production', 'https://www.luxtimee.com'),
    ).toBeNull();
    expect(
      productionFrontendMisconfigWarning('development', 'http://localhost:3000'),
    ).toBeNull();
  });
});
