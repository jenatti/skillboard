import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { SessionGuard } from './guards/session.guard';
import type { Response, Request } from 'express';
import { RequestResetDto } from './dtos/request-reset.dto';
import { ResetDto } from './dtos/reset.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(body);
    if ((result as any).setCookie && (result as any).refreshToken) {
      res.cookie('refresh_token', (result as any).refreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/',
      });
    }
    return { accessToken: (result as any).accessToken };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(body);
    if (result.setCookie) {
      res.cookie('refresh_token', result.refreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/'
      });
    }
    return { accessToken: result.accessToken };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = (req.cookies?.refresh_token as string) || (req.body?.refreshToken as string);
    const result = await this.authService.refresh(token);
    if (result.setCookie) {
      res.cookie('refresh_token', result.refreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/'
      });
    }
    return { accessToken: result.accessToken };
  }

  @Get('refresh')
  async refreshGet(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.refresh(req, res);
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = (req.cookies?.refresh_token as string) || (req.body?.refreshToken as string);
    await this.authService.logout(token);
    res.clearCookie('refresh_token', { path: '/' });
    return { success: true };
  }

  @UseGuards(SessionGuard)
  @Get('me')
  async me(@Req() req: any) {
    return this.authService.me(req.user.userId);
  }

  @Post('request-reset')
  @HttpCode(200)
  async requestReset(@Body() body: RequestResetDto) {
    return this.authService.requestReset(body);
  }

  @Post('reset')
  @HttpCode(200)
  async reset(@Body() body: ResetDto) {
    return this.authService.resetPassword(body);
  }

  @Get('verify')
  async verify(@Req() req: Request) {
    const token = (req.query as any).token as string;
    return this.authService.verifyEmail(token);
  }
}


