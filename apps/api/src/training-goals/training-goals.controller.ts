import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/guards/session.guard';
import { TrainingGoalsService } from './training-goals.service';
import { GoalStatus } from '@prisma/client';

@Controller('orgs/:orgId/training-goals')
@UseGuards(SessionGuard)
export class TrainingGoalsController {
  constructor(private readonly trainingGoalsService: TrainingGoalsService) {}

  @Get()
  async listOrgGoals(@Param('orgId') orgId: string, @Req() req: any) {
    const userId = req.user.userId;
    return this.trainingGoalsService.listOrgGoals(orgId, userId);
  }

  @Post()
  async createGoal(
    @Param('orgId') orgId: string,
    @Body() data: { title: string; description?: string; dueDate?: Date },
    @Req() req: any,
  ) {
    const userId = req.user.userId;
    return this.trainingGoalsService.createGoal(orgId, userId, data);
  }

  @Put(':goalId')
  async updateGoal(
    @Param('orgId') orgId: string,
    @Param('goalId') goalId: string,
    @Body() data: { title?: string; description?: string; dueDate?: Date },
    @Req() req: any,
  ) {
    const userId = req.user.userId;
    return this.trainingGoalsService.updateGoal(orgId, goalId, userId, data);
  }

  @Delete(':goalId')
  async deleteGoal(
    @Param('orgId') orgId: string,
    @Param('goalId') goalId: string,
    @Req() req: any,
  ) {
    const userId = req.user.userId;
    return this.trainingGoalsService.deleteGoal(orgId, goalId, userId);
  }
}

@Controller('users/:userId/goals')
@UseGuards(SessionGuard)
export class UserGoalsController {
  constructor(private readonly trainingGoalsService: TrainingGoalsService) {}

  @Get()
  async getUserGoals(@Param('userId') userId: string, @Req() req: any) {
    const currentUserId = req.user.userId;
    return this.trainingGoalsService.getUserGoals(currentUserId, userId);
  }

  @Post(':goalId')
  async updateUserGoal(
    @Param('userId') userId: string,
    @Param('goalId') goalId: string,
    @Body() data: { status: GoalStatus },
    @Req() req: any,
  ) {
    const currentUserId = req.user.userId;
    return this.trainingGoalsService.updateUserGoal(currentUserId, userId, goalId, data.status);
  }
}
