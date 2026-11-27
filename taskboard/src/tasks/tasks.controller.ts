import { BadRequestException, Body, Query, Controller, Post, Get, Patch, Delete, Param } from '@nestjs/common';
import { CreateTaskDto } from './task.dto.js';
import { TasksService } from './tasks.service.js';


@Controller('tasks')
export class TasksController {
    constructor(private readonly tasksService: TasksService) {}
    @Post()
    createTask(@Body() createTaskDto: CreateTaskDto) {
        if (!createTaskDto?.title?.trim()) throw new BadRequestException('Title is required');
        if (createTaskDto.title.length > 120) throw new BadRequestException('title too long');
        return this.tasksService.createTask(createTaskDto);
        }

    @Get('status')
    getTasksByStatus(@Query('status') status: string) {
        return this.tasksService.getTasksByStatus(status);
    }
    
    @Get()
    getTasks() {
        return this.tasksService.getTasks();
    }

    @Patch(':id')
    updateTask(@Param('id') id: string, @Body() updateTaskDto: Partial<CreateTaskDto>) {
        return this.tasksService.updateTask(id, updateTaskDto);
    }

    @Delete(':id')
    deleteTask(@Param('id') id: string) {
        return this.tasksService.deleteTask(id);
    }

}
