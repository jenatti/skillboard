import { Controller, Get, Post, Put, Delete, Body, Param, Req, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/guards/session.guard';
import { SkillsService } from './skills.service';
import { SkillLevel } from '@prisma/client';

@Controller('orgs/:orgId/skills')
@UseGuards(SessionGuard)
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get()
  async listOrgSkills(@Param('orgId') orgId: string, @Req() req: any) {
    const userId = req.user.userId;
    return this.skillsService.listOrgSkills(orgId, userId);
  }

  @Post()
  async createSkill(
    @Param('orgId') orgId: string,
    @Body() data: { name: string; description?: string },
    @Req() req: any,
  ) {
    const userId = req.user.userId;
    return this.skillsService.createSkill(orgId, userId, data);
  }

  @Put(':skillId')
  async updateSkill(
    @Param('orgId') orgId: string,
    @Param('skillId') skillId: string,
    @Body() data: { name?: string; description?: string },
    @Req() req: any,
  ) {
    const userId = req.user.userId;
    return this.skillsService.updateSkill(orgId, skillId, userId, data);
  }

  @Delete(':skillId')
  async deleteSkill(
    @Param('orgId') orgId: string,
    @Param('skillId') skillId: string,
    @Req() req: any,
  ) {
    const userId = req.user.userId;
    return this.skillsService.deleteSkill(orgId, skillId, userId);
  }
}

@Controller('users/:userId/skills')
@UseGuards(SessionGuard)
export class UserSkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get()
  async getUserSkills(@Param('userId') userId: string, @Req() req: any) {
    const currentUserId = req.user.userId;
    return this.skillsService.getUserSkills(currentUserId, userId);
  }

  @Post()
  async updateUserSkill(
    @Param('userId') userId: string,
    @Body() data: { skillId: string; level: SkillLevel },
    @Req() req: any,
  ) {
    const currentUserId = req.user.userId;
    return this.skillsService.updateUserSkill(currentUserId, userId, data.skillId, data.level);
  }

  @Delete(':skillId')
  async deleteUserSkill(
    @Param('userId') userId: string,
    @Param('skillId') skillId: string,
    @Req() req: any,
  ) {
    const currentUserId = req.user.userId;
    return this.skillsService.deleteUserSkill(currentUserId, userId, skillId);
  }
}
