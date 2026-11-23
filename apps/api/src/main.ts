import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './modules/app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { cors: false, bodyParser: false });
  app.enableShutdownHooks();
  // Behind a reverse proxy (e.g. Railway) set TRUST_PROXY=1 so rate limits key on the client IP, not the proxy's.
  const trustProxyHops = Number(process.env.TRUST_PROXY ?? 0);
  if (Number.isInteger(trustProxyHops) && trustProxyHops > 0) app.set('trust proxy', trustProxyHops);
  app.use(helmet());
  app.useBodyParser('json', { limit: process.env.JSON_BODY_LIMIT ?? '7mb' });
  app.setGlobalPrefix('api/v1');
  if (process.env.NODE_ENV !== 'production' || process.env.API_DOCS_ENABLED === 'true') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Tax Intelligence Brasil API')
      .setDescription('API multiempresa para gestão e integração de motores fiscais. Produto independente.')
      .setVersion('0.1.0')
      .build();
    SwaggerModule.setup('api/v1/docs', app, SwaggerModule.createDocument(app, swaggerConfig));
  }
  app.enableCors({
    origin: (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',').map((value) => value.trim()),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-ID'],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
