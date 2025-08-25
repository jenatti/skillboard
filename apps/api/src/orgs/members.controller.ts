import { Body, Controller, Delete, Get, Param, Patch, Req, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { SessionGuard } from '../auth/guards/session.guard'
import { TenantMembershipGuard } from '../auth/guards/tenant.guard'
import { Roles, RolesGuard } from '../auth/guards/roles.guard'
import { OrgsService } from './orgs.service'
import type { Role } from '@prisma/client'

@UseGuards(SessionGuard, TenantMembershipGuard, RolesGuard)
@Controller('/orgs/:orgId/members')
export class MembersController {
  constructor(private readonly orgs: OrgsService) {}

  @Roles('OWNER', 'ADMIN')
  @Get()
  async list(@Param('orgId') orgId: string, @Req() req: any) {
    const membership = req.membership as { role: Role }
    return this.orgs.listMembers(membership.role, orgId)
  }

  @Roles('OWNER', 'ADMIN')
  @Patch('/:userId')
  async change(@Param('orgId') orgId: string, @Param('userId') userId: string, @Body() body: { role: Role }, @Req() req: any) {
    const membership = req.membership as { role: Role }
    return this.orgs.changeRole(membership.role, orgId, userId, body.role)
  }

  @Roles('OWNER', 'ADMIN')
  @Delete('/:userId')
  async remove(@Param('orgId') orgId: string, @Param('userId') userId: string, @Req() req: any) {
    const membership = req.membership as { role: Role }
    return this.orgs.removeMember(membership.role, orgId, userId)
  }
}


