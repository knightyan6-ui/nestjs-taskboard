import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller.js';
import { InMemoryTasksRepository, TASKS_REPOSITORY } from './tasks.repository.js';
import { TasksService } from './tasks.service.js';
import { JsonFileTasksRepository} from './json-file.tasks.repository.js'
@Module({
  controllers: [TasksController],
  providers: [ {
      provide: TASKS_REPOSITORY,
      useClass: JsonFileTasksRepository,
    },
  
    TasksService,
  ],
  exports: [TasksService , TASKS_REPOSITORY],
})
export class TasksModule {}
