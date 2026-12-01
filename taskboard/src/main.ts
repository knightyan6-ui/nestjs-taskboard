import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import {ConfigService} from '@nestjs/config'
import { Logger } from '@nestjs/common';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
 await app.listen(configService.getOrThrow<number>('PORT'));
  Logger.log(`HTTP 服务已启动：${await app.getUrl()}`, 'Bootstrap');
}
await bootstrap();
