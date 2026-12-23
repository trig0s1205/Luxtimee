import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { join } from 'path';
import { AppModule } from './app.module';
import { assertProductionRefreshSecret, productionFrontendMisconfigWarning } from './auth/refresh-secret';
import { AbuseGuardMiddleware } from './common/middleware/abuse-guard.middleware';

async function bootstrap() {
  assertProductionRefreshSecret({
    nodeEnv: process.env.NODE_ENV,
    jwtSecret: process.env.JWT_SECRET,
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
  });
  const misconfig = productionFrontendMisconfigWarning(
    process.env.NODE_ENV,
    process.env.FRONTEND_URL,
  );
  if (misconfig) {
    console.error(`\n*** ${misconfig} ***\n`);
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1);
  const isProd = process.env.NODE_ENV === 'production';
  const frontendOrigins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const allowedOrigins = new Set(frontendOrigins);
  for (const origin of frontendOrigins) {
    try {
      const parsed = new URL(origin);
      if (parsed.hostname.startsWith('www.')) {
        allowedOrigins.add(`${parsed.protocol}//${parsed.hostname.slice(4)}`);
      } else {
        allowedOrigins.add(`${parsed.protocol}//www.${parsed.hostname}`);
      }
    } catch {
      /* ignore */
    }
  }

  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads',
    maxAge: '30d',
  });
  app.use(cookieParser());

  const abuseGuard = new AbuseGuardMiddleware();
  app.use((req, res, next) => abuseGuard.use(req, res, next));

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: isProd
        ? {
            useDefaults: false,
            directives: {
              defaultSrc: ["'none'"],
              baseUri: ["'none'"],
              formAction: ["'none'"],
              frameAncestors: ["'none'"],
              objectSrc: ["'none'"],
              scriptSrc: ["'none'"],
              styleSrc: ["'none'"],
              connectSrc: ["'none'"],
              fontSrc: ["'none'"],
              imgSrc: ["'self'"],
              mediaSrc: ["'self'"],
            },
          }
        : false,
      hsts: isProd
        ? { maxAge: 31536000, includeSubDomains: true, preload: true }
        : false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      frameguard: { action: 'deny' },
    }),
  );
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.enableCors({
    origin: isProd
      ? (origin, callback) => {
          if (!origin || allowedOrigins.has(origin)) {
            callback(null, true);
            return;
          }
          callback(null, false);
        }
      : true,
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Origin',
      'X-Requested-With',
      'X-Wholesale-Token',
    ],
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    maxAge: 86400,
  });

  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '0.0.0.0';
  await app.listen(port, host);
  // eslint-disable-next-line no-console
  console.log(
    `LUXTIMEE API escuchando en http://${host}:${port}/api/v1/health`,
  );
}

bootstrap();
