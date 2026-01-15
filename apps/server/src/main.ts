/**
 * 应用入口
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // 启用 CORS
  app.enableCors({
    origin: '*', // 生产环境应该限制域名
    credentials: true,
  });

  const port = process.env.PORT || 3001;
  await app.listen(port);

  logger.log(`服务器运行在端口 ${port}`);
  logger.log(`WebSocket 端点: ws://localhost:${port}`);
}

bootstrap();
