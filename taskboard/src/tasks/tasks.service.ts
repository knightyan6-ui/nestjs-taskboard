import { Inject, Injectable } from '@nestjs/common';
import { CreateTaskDto as Task } from './task.dto.js';
import { TASKS_REPOSITORY } from './tasks.repository.js';
import type { TasksRepository } from './tasks.repository.js';

@Injectable()
export class TasksService {
  constructor(
    @Inject(TASKS_REPOSITORY)
    private readonly tasksRepository: TasksRepository,
  ) {}

  createTask(task: Task): Promise<Task> {
    return this.tasksRepository.createTask(task);
  }

  getTasks(): Promise<Task[]> {
    return this.tasksRepository.getTasks();
  }

  getTasksByStatus(status: string): Promise<Task[]> {
    return this.tasksRepository.getTasksByStatus(status);
  }

  updateTask(id: string, updatedFields: Partial<Task>): Promise<Task | undefined> {
    return this.tasksRepository.updateTask(id, updatedFields);
  }

  deleteTask(id: string): Promise<boolean> {
    return this.tasksRepository.deleteTask(id);
  }
}