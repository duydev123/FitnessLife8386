import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export function isEmailConfigured(): boolean {
  return Boolean(env.SMTP_HOST?.trim());
}

export async function sendMail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  const host = env.SMTP_HOST?.trim();
  if (!host) {
    return false;
  }

  const transporter = nodemailer.createTransport({
    host,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(env.SMTP_USER && env.SMTP_PASS
      ? {
          auth: {
            user: env.SMTP_USER.trim(),
            pass: env.SMTP_PASS.replace(/\s+/g, ''),
          },
        }
      : {}),
  });

  try {
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return true;
  } catch (err) {
    console.error('[MAILER] Failed to send email:', err);
    return false;
  }
}

