import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { Response, Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: RegisterDto) {
    return this.authService.register(body);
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

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: any) {
    return this.authService.me(req.user.userId);
  }
}


