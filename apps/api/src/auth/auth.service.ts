import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { PasswordService } from './crypto/password.service';
import { JwtAuthProvider } from './providers/jwt-auth.provider';
import { OneTimeTokenProvider } from './providers/one-time-token.provider';
import { EmailService } from './email/email.service';
import { RequestResetDto } from './dtos/request-reset.dto';
import { ResetDto } from './dtos/reset.dto';
import { env } from '@sf/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly jwt: JwtAuthProvider,
    private readonly oneTime: OneTimeTokenProvider,
    private readonly email: EmailService,
  ) {}

  async register(body: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new UnauthorizedException('Email already registered');
    }
    const passwordHash = body.password ? await this.passwordService.hashPassword(body.password) : null;
    const user = await this.prisma.user.create({ data: { email: body.email, passwordHash } });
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
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
    return user;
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


