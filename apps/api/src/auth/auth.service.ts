import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { PasswordService } from './crypto/password.service';
import { JwtAuthProvider } from './providers/jwt-auth.provider';
import { OneTimeTokenProvider } from './providers/one-time-token.provider';
import { EmailService } from './email/email.service';
import { RequestResetDto } from './dtos/request-reset.dto';
import { ResetDto } from './dtos/reset.dto';
import { env, isSelfServeOrgAllowed } from '@sf/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly jwt: JwtAuthProvider,
    private readonly oneTime: OneTimeTokenProvider,
    private readonly email: EmailService,
    private readonly jwtService: JwtService,
  ) {}

  async register(body: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new UnauthorizedException('Email already registered');
    }
    const passwordHash = body.password ? await this.passwordService.hashPassword(body.password) : null;
    const user = await this.prisma.user.create({ data: { email: body.email, passwordHash } });
    
    // Check if self-serve org creation is allowed
    if (isSelfServeOrgAllowed && body.orgName) {
      const org = await this.prisma.organization.create({ data: { name: body.orgName } })
      await this.prisma.membership.create({ data: { userId: user.id, orgId: org.id, role: 'OWNER' } })
    }
    // TODO(saas-foundry): send welcome email
    if (env.REQUIRE_EMAIL_VERIFICATION) {
      const token = this.oneTime.sign(user.id, 'verify');
      const link = `${env.APP_ORIGIN}/verify?token=${encodeURIComponent(token)}`;
      await this.email.sendVerify(user.email, link);
      // Do not log in until verified
      return { verifyEmailSent: true };
    }
    const { accessToken, refreshToken } = await this.jwt.issueTokens(user.id);
    return { accessToken, refreshToken, setCookie: true };
  }

  async login(body: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (env.REQUIRE_EMAIL_VERIFICATION && !user.emailVerified) {
      throw new UnauthorizedException('Email not verified');
    }
    const ok = await this.passwordService.verifyPassword(body.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    const { accessToken, refreshToken } = await this.jwt.issueTokens(user.id);
    return { accessToken, refreshToken, setCookie: true };
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) throw new UnauthorizedException('Missing token');
    const userId = await this.jwt.verifyAndRotateRefreshToken(refreshToken);
    const accessToken = await this.jwt.issueAccessToken(userId);
    const newRefresh = await this.jwt.issueRefreshToken(userId);
    return { accessToken, refreshToken: newRefresh, setCookie: true };
  }

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    await this.prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, platformRole: true, memberships: { select: { orgId: true, role: true } } } });
    return user;
  }

  async resolveUserIdFromRequest(req: any, res?: any): Promise<string | null> {
    const auth = req.headers?.authorization as string | undefined
    if (auth?.startsWith('Bearer ')) {
      const token = auth.slice(7)
      try {
        const decoded = this.jwtService.verify(token, { secret: env.JWT_ACCESS_SECRET }) as any
        return decoded?.sub || null
      } catch {}
    }
    let refresh = req.cookies?.refresh_token as string | undefined
    if (!refresh && typeof req.headers?.cookie === 'string') {
      const m = req.headers.cookie.split(';').map(s => s.trim()).find(s => s.startsWith('refresh_token='))
      if (m) refresh = m.substring('refresh_token='.length)
    }
    if (refresh) {
      try {
        const existing = await this.prisma.refreshToken.findUnique({ where: { token: refresh } })
        if (existing && existing.expiresAt.getTime() > Date.now()) {
          return existing.userId
        }
      } catch {}
    }
    return null
  }

  // Password reset
  async requestReset(body: RequestResetDto) {
    const user = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (user) {
      const token = this.oneTime.sign(user.id, 'reset');
      const link = `${env.APP_ORIGIN}/reset?token=${encodeURIComponent(token)}`;
      await this.email.sendReset(user.email, link);
    }
    return { ok: true };
  }

  async resetPassword(body: ResetDto) {
    let uid: string;
    try {
      const decoded = this.oneTime.verify(body.token, 'reset');
      uid = decoded.sub;
    } catch {
      throw new BadRequestException('Invalid or expired token');
    }
    const hash = await this.passwordService.hashPassword(body.newPassword);
    await this.prisma.user.update({ where: { id: uid }, data: { passwordHash: hash } });
    await this.prisma.refreshToken.deleteMany({ where: { userId: uid } });
    return { ok: true };
  }

  // Email verify
  async verifyEmail(token: string) {
    let uid: string;
    try {
      const decoded = this.oneTime.verify(token, 'verify');
      uid = decoded.sub;
    } catch {
      throw new BadRequestException('Invalid or expired token');
    }
    await this.prisma.user.update({ where: { id: uid }, data: { emailVerified: true } });
    return { ok: true };
  }
}


