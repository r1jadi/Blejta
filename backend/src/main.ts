import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { buildCorsOriginCheck } from './config/cors';

/**
 * Entry point for local dev, Docker and Vercel. Vercel detects this file and runs it as a
 * serverless function (zero-config NestJS), so it must keep calling app.listen().
 */
async function bootstrap() {
  // rawBody keeps the unparsed request body on req.rawBody, needed to verify Stripe webhook signatures.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Behind Vercel (or another proxy) the client IP is in X-Forwarded-For. Without this, every
  // request looks like it comes from the proxy and the rate limiter throttles all users together.
  if (process.env.VERCEL || config.get('TRUST_PROXY') === 'true') {
    app.set('trust proxy', true);
  }

  app.use(helmet());

  const { origin, allowed } = buildCorsOriginCheck(
    config.get<string>('FRONTEND_URL'),
    config.get<string>('CORS_ORIGINS', ''),
  );
  app.enableCors({ origin });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties without decorators
      forbidNonWhitelisted: true, // ...and reject requests that send them
      transform: true,
    }),
  );
  app.enableShutdownHooks();

  const port = config.get<number>('PORT', 7058);
  await app.listen(port);
  logger.log(`Backend listening on port ${port} (CORS: ${allowed.join(', ')})`);
}

bootstrap();
