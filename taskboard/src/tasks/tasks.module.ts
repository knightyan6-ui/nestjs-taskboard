import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller.js';
import { InMemoryTasksRepository, TASKS_REPOSITORY } from './tasks.repository.js';
import { TasksService } from './tasks.service.js';

@Module({
  controllers: [TasksController],
  providers: [ {
      provide: TASKS_REPOSITORY,
      useClass: InMemoryTasksRepository,
    },
  
    TasksService,
  ],
  exports: [TasksService , TASKS_REPOSITORY],
})
export class TasksModule {}
