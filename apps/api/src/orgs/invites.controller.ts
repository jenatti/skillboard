import { Body, Controller, Get, Param, Post, Req, Res, UseGuards, BadRequestException, ConflictException } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { SessionGuard } from '../auth/guards/session.guard'
import { TenantMembershipGuard } from '../auth/guards/tenant.guard'
import { Roles, RolesGuard } from '../auth/guards/roles.guard'
import { OrgsService } from './orgs.service'
import { EmailService } from '../auth/email/email.service'
import type { Role } from '@prisma/client'
import { env } from '@sf/config'
import { AuthService } from '../auth/auth.service'
import { PrismaService } from '../prisma/prisma.service'
import { JwtService } from '@nestjs/jwt'

@Controller()
export class InvitesController {
  constructor(
    private readonly orgs: OrgsService,
    private readonly email: EmailService,
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  @UseGuards(SessionGuard)
  @Post('/invites/accept')
  async accept(@Body() body: { token: string }, @Req() req: any) {
    const result = await this.orgs.acceptInvite(req.user.userId, body.token)
    return result
  }

  @Get('/invites/:token')
  async getByToken(@Param('token') token: string) {
    const info = await this.orgs.getInviteByToken(token)
    return info
  }

  // Register a user from invite (email/org derived from token). Body: { token, password }
  @Post('/invites/register')
  async registerFromInvite(@Body() body: { token: string; password: string }, @Res({ passthrough: true }) res: any) {
    if (!body?.token || !body?.password) throw new BadRequestException('Missing fields')
    // Validate invite and extract email
    let payload: any
    try {
      payload = this.jwt.verify(body.token, { secret: env.INVITE_TOKEN_SECRET })
    } catch {
      throw new BadRequestException('Invalid or expired token')
    }
    const email: string = payload?.email
    if (!email) throw new BadRequestException('Invalid token payload')
    // If user exists, guide to login
    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) throw new ConflictException('Account already exists. Please log in to accept the invite.')
    // Create account
    const reg = await this.auth.register({ email, password: body.password })
    if ((reg as any).refreshToken) {
      res.cookie('refresh_token', (reg as any).refreshToken, { httpOnly: true, sameSite: 'lax', secure: false, path: '/' })
    }
    // Accept invite as new user
    const user = await this.prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } })
    const result = await this.orgs.acceptInvite(user.id, body.token)
    return { ok: true, orgId: result.orgId, accessToken: (reg as any).accessToken }
  }

  @UseGuards(SessionGuard, TenantMembershipGuard, RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @Post('/orgs/:orgId/invites')
  async create(@Param('orgId') orgId: string, @Body() body: { email: string; role: Exclude<Role, 'OWNER'> }, @Req() req: any) {
    const membership = req.membership as { role: Role }
    const { token } = await this.orgs.createOrResendInvite(membership.role, orgId, body.email, body.role)
    const link = `${env.APP_ORIGIN}/invites/accept?token=${encodeURIComponent(token)}`
    const org = await this.orgs.getOrg(orgId)
    // Fire-and-forget email to avoid blocking invite creation if SMTP is slow
    void this.email.sendInvite(body.email, link, org.name, body.role).catch(() => {})
    return { ok: true }
  }
}


