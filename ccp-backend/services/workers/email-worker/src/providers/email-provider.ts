import nodemailer from 'nodemailer';
import { logger } from '@ccp/shared';

export interface EmailPayload {
  to: string;
  name?: string;
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
}

export interface EmailResult {
  success: boolean;
  externalId?: string;
  error?: string;
  response?: Record<string, unknown>;
}

export interface EmailProvider {
  send(payload: EmailPayload): Promise<EmailResult>;
}

class MockEmailProvider implements EmailProvider {
  async send(payload: EmailPayload): Promise<EmailResult> {
    const delay = 100 + Math.random() * 400;
    await new Promise((resolve) => setTimeout(resolve, delay));

    const success = Math.random() < 0.95;

    if (success) {
      const externalId = `mock-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      logger.debug('Mock email sent', {
        to: payload.to,
        subject: payload.subject,
        externalId,
        delayMs: Math.round(delay),
      });

      return {
        success: true,
        externalId,
        response: {
          provider: 'mock',
          accepted: [payload.to],
          delayMs: Math.round(delay),
        },
      };
    }

    logger.debug('Mock email send failure (simulated)', {
      to: payload.to,
      subject: payload.subject,
    });

    return {
      success: false,
      error: 'Simulated email delivery failure',
      response: { provider: 'mock', rejected: [payload.to] },
    };
  }
}

class SmtpEmailProvider implements EmailProvider {
  private transporter: nodemailer.Transporter;

  constructor(smtpConfig: Record<string, unknown>) {
    this.transporter = nodemailer.createTransport({
      host: smtpConfig.host as string,
      port: (smtpConfig.port as number) || 587,
      secure: (smtpConfig.secure as boolean) || false,
      auth: smtpConfig.auth
        ? {
            user: (smtpConfig.auth as Record<string, unknown>).user as string,
            pass: (smtpConfig.auth as Record<string, unknown>).pass as string,
          }
        : undefined,
    });
  }

  async send(payload: EmailPayload): Promise<EmailResult> {
    try {
      const info = await this.transporter.sendMail({
        from: `"CCP Notifications" <noreply@ccp.local>`,
        to: payload.name ? `"${payload.name}" <${payload.to}>` : payload.to,
        cc: payload.cc?.join(', '),
        bcc: payload.bcc?.join(', '),
        subject: payload.subject,
        html: payload.body,
      });

      return {
        success: true,
        externalId: info.messageId,
        response: {
          provider: 'smtp',
          messageId: info.messageId,
          accepted: info.accepted,
          rejected: info.rejected,
        },
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message,
        response: { provider: 'smtp', errorCode: err.code },
      };
    }
  }
}

export function getEmailProvider(providerConfig: Record<string, unknown>): EmailProvider {
  if (providerConfig.host && providerConfig.type === 'smtp') {
    logger.info('Using SMTP email provider', { host: providerConfig.host });
    return new SmtpEmailProvider(providerConfig);
  }

  logger.info('Using mock email provider');
  return new MockEmailProvider();
}
