import { Injectable } from '@nestjs/common'
import nodemailer from 'nodemailer'
import { env } from '@sf/config'

@Injectable()
export class EmailService {
  private transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  })

  async sendReset(to: string, link: string): Promise<void> {
    await this.transporter.sendMail({
      to,
      from: 'no-reply@saas-foundry.local',
      subject: 'Reset your password',
      html: `<div style="font-family:sans-serif">
        <h2>Password reset</h2>
        <p>Click the button below to set a new password. This link expires soon.</p>
        <p><a style="display:inline-block;padding:10px 16px;background:#000;color:#fff;text-decoration:none;border-radius:6px" href="${link}">Reset password</a></p>
        <p>If you didn't request this, you can ignore this email.</p>
        <!-- TODO(saas-foundry): add HTML email template polish, link branding, and prod cookie flags. -->
      </div>`
    })
  }

  async sendVerify(to: string, link: string): Promise<void> {
    await this.transporter.sendMail({
      to,
      from: 'no-reply@saas-foundry.local',
      subject: 'Verify your email',
      html: `<div style="font-family:sans-serif">
        <h2>Verify your email</h2>
        <p>Click the button below to verify your email address.</p>
        <p><a style="display:inline-block;padding:10px 16px;background:#000;color:#fff;text-decoration:none;border-radius:6px" href="${link}">Verify email</a></p>
      </div>`
    })
  }
}


