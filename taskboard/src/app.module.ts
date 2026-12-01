import { Module} from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { TasksModule } from './tasks/tasks.module.js';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.schema.js';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal:true,
      validate: (config) => envSchema.parse(config),
    }),
    TasksModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
