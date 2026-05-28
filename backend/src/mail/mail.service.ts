// ============================================================================
// MAIL SERVICE — wraps Nodemailer so any module can do:
//   constructor(private mail: MailService) {}
//   await this.mail.send(...)
// ============================================================================
// HOW IT WORKS:
//   * Nodemailer uses SMTP to talk to a real mail server (Gmail, Outlook...).
//   * We read SMTP_HOST / SMTP_USER / SMTP_PASSWORD from .env.
//   * For Gmail you MUST use an "App Password" (not your normal password).
//     See .env for the link.
//   * If SMTP_USER is empty we run in "log-only" mode (useful for the exam
//     so the project works without setting up a Gmail account).
// ============================================================================
import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    if (process.env.SMTP_USER) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 465),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });
    }
  }

  // Send any email. Falls back to console.log if SMTP isn't configured.
  async send(to: string, subject: string, html: string) {
    if (!this.transporter) {
      this.logger.warn(
        `[MAIL MOCK] To: ${to} | Subject: ${subject}\n${html}`,
      );
      return;
    }
    await this.transporter.sendMail({
      from: process.env.MAIL_FROM || 'no-reply@example.com',
      to,
      subject,
      html,
    });
  }

  // Convenience helper for forgot-password emails.
  async sendPasswordReset(to: string, name: string, resetUrl: string) {
    const html = `
      <h2>Password Reset</h2>
      <p>Hi ${name},</p>
      <p>Click the link below to choose a new password. The link is valid for 30 minutes.</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `;
    await this.send(to, 'Reset your password', html);
  }

  // Convenience helper for generic notifications (e.g. report ready).
  async sendNotification(to: string, subject: string, message: string) {
    await this.send(to, subject, `<p>${message}</p>`);
  }
}
