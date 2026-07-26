import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { json } from 'express';
import { AppModule } from './app.module';
import { env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Screenshots ride along in the report body as data URLs.
  app.use(json({ limit: '6mb' }));
  app.enableCors({ origin: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(env.port, '0.0.0.0');
  Logger.log(`API listening on ${env.port}`, 'Bootstrap');
}

void bootstrap();
