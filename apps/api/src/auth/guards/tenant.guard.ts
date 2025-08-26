import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { isSuperuser } from '@sf/config'
import type { Request } from 'express'

@Injectable()
export class TenantMembershipGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: any; membership?: any }>()
    const userId = (req as any).user?.userId as string | undefined
    const orgId = (req.params as any)?.orgId as string | undefined
    if (!userId || !orgId) throw new ForbiddenException('Forbidden')
    
    // Get the full user object to check platform role
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, platformRole: true }
    })
    
    if (!user) throw new ForbiddenException('User not found')
    
    // Superusers can access any organization
    if (isSuperuser(user)) {
      // Create a fake membership with OWNER role for superusers
      ;(req as any).membership = { role: 'OWNER', userId, orgId }
      return true
    }
    
    // Regular users must be members of the organization
    const membership = await this.prisma.membership.findUnique({ where: { userId_orgId: { userId, orgId } } })
    if (!membership) throw new ForbiddenException('Not a member of this organization')
    ;(req as any).membership = membership
    return true
  }
}


