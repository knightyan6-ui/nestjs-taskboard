import { Injectable } from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { CreateTaskDto } from './task.dto.js';
import type { TasksRepository } from './tasks.repository.js';

/**
 * 把任务存到 JSON 文件的仓库实现。
 *
 * 存在的意义：证明「换实现不用改调用方」——
 * 只要 tasks.module.ts 里把 useClass 从 InMemoryTasksRepository 换成这个类，
 * Controller 和 Service 一行都不用动，数据就从「重启即丢」变成「落盘持久化」。
 *
 * 注意：这是一个教学用的实现，不是生产方案。
 * 它暴露的并发覆盖、无索引、全量读写等问题，正是第 4 周换成 PostgreSQL 的理由。
 */
@Injectable()
export class JsonFileTasksRepository implements TasksRepository {
  // 用 process.cwd() 而不是 import.meta.dirname：
  // 编译后代码位于 dist/tasks/，用 dirname 会把数据文件写进 dist 里。
  private readonly file = join(process.cwd(), 'data', 'tasks.json');

  // 串行队列：多个请求同时「读-改-写」会互相覆盖，这里让它们排队执行。
  private queue: Promise<unknown> = Promise.resolve();

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const next = this.queue.then(job, job);
    this.queue = next.catch(() => undefined);
    return next;
  }

  private async load(): Promise<CreateTaskDto[]> {
    try {
      const raw = await readFile(this.file, 'utf8');
      return JSON.parse(raw) as CreateTaskDto[];
    } catch (error) {
      // 文件还不存在 = 还没存过任何任务
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  private async save(tasks: CreateTaskDto[]): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    await writeFile(this.file, JSON.stringify(tasks, null, 2), 'utf8');
  }

  createTask(task: CreateTaskDto): Promise<CreateTaskDto> {
    return this.enqueue(async () => {
      const tasks = await this.load();
      tasks.push(task);
      await this.save(tasks);
      return task;
    });
  }

  getTasks(): Promise<CreateTaskDto[]> {
    return this.enqueue(() => this.load());
  }

  getTasksByStatus(status: string): Promise<CreateTaskDto[]> {
    return this.enqueue(async () => {
      const tasks = await this.load();
      return tasks.filter((task) => task.status === status);
    });
  }

  updateTask(
    id: string,
    updatedFields: Partial<CreateTaskDto>,
  ): Promise<CreateTaskDto | undefined> {
    return this.enqueue(async () => {
      const tasks = await this.load();
      const task = tasks.find((item) => item.id === id);
      if (!task) {
        return undefined;
      }
      Object.assign(task, updatedFields);
      await this.save(tasks);
      return task;
    });
  }

  deleteTask(id: string): Promise<boolean> {
    return this.enqueue(async () => {
      const tasks = await this.load();
      const remaining = tasks.filter((item) => item.id !== id);
      if (remaining.length === tasks.length) {
        return false;
      }
      await this.save(remaining);
      return true;
    });
  }
}
