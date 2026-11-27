import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service.js';
import { TasksModule } from './tasks.module.js';

describe('TasksService', () => {
  let service: TasksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [TasksModule],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should use the injected repository to store tasks', async () => {
    const task = {
      id: 'task-1',
      title: 'Test task',
      description: 'Repository injection',
      status: 'pending',
      createdAt: new Date(),
    };

    await service.createTask(task);

    await expect(service.getTasks()).resolves.toEqual([task]);
  });
});
