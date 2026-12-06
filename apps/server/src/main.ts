import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({
    origin: '*',
    credentials: true,
  });

  app.getHttpAdapter().get('/health', (_request: Request, response: Response) => {
    response.status(200).json({ status: 'ok' });
  });

  const clientDirectory = resolve(__dirname, '../../client/dist');
  if (existsSync(resolve(clientDirectory, 'index.html'))) {
    app.useStaticAssets(clientDirectory);
  }

  const port = Number(process.env.PORT || 4000);
  await app.listen(port, '0.0.0.0');
  console.log(`BombArena Game Server is listening on port ${port}`);
}
bootstrap();
