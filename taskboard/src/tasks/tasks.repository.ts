import { Injectable } from '@nestjs/common';
import { CreateTaskDto } from './task.dto.js';

export const TASKS_REPOSITORY = Symbol('TASKS_REPOSITORY');

export interface TasksRepository {
    createTask(task: CreateTaskDto): Promise<CreateTaskDto>;
    getTasks(): Promise<CreateTaskDto[]>;
    getTasksByStatus(status: string): Promise<CreateTaskDto[]>;
    updateTask(id: string, updatedFields: Partial<CreateTaskDto>): Promise<CreateTaskDto | undefined>;
    deleteTask(id: string): Promise<boolean>;
}

@Injectable()
export class InMemoryTasksRepository implements TasksRepository {
    private readonly tasks = new Map<string, CreateTaskDto>();

    createTask(task: CreateTaskDto): Promise<CreateTaskDto> {
        this.tasks.set(task.id, task);
        return Promise.resolve(task);
    }

    getTasks(): Promise<CreateTaskDto[]> {
        return Promise.resolve(Array.from(this.tasks.values()));
    }

    getTasksByStatus(status: string): Promise<CreateTaskDto[]> {
        const tasks = Array.from(this.tasks.values()).filter((task) => task.status === status);
        return Promise.resolve(tasks);
    }

    updateTask(
        id: string,
        updatedFields: Partial<CreateTaskDto>,
    ): Promise<CreateTaskDto | undefined> {
        const task = this.tasks.get(id);
        if (!task) {
            return Promise.resolve(undefined);
        }

        Object.assign(task, updatedFields);
        return Promise.resolve(task);
    }

    deleteTask(id: string): Promise<boolean> {
        return Promise.resolve(this.tasks.delete(id));
    }
}