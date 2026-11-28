import type { Request, Response } from 'express';

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { HttpService } from '@nestjs/axios';

import { createLogger, format, transports } from 'winston';

import { firstValueFrom } from 'rxjs';

import { envs } from '@configs';

@Injectable()
export class LogService {
  private readonly discordWebhookUrl = envs.discordWebhookUrl;
  private readonly fileLogger: ReturnType<typeof createLogger>;

  constructor(private readonly httpService: HttpService) {
    this.fileLogger = createLogger({
      transports: [
        new transports.File({
          filename: `logs/${LogService.getLogFilename()}-info.log`,
          format: format.combine(
            format.json(),
            format.printf((info) => JSON.stringify(info.message)),
          ),
        }),
      ],
    });
  }

  logger = new Logger('', { timestamp: true });

  private static getLogFilename(): string {
    const date = new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  saveFileLog(req: Request, res: Response): void {
    const messageLog = `Method: ${req.method},Time: ${new Date().toISOString()}, Path: ${req.path}, Status: ${res.statusCode}`;
    this.fileLogger.info(messageLog);
  }

  errorLog(exception: Error) {
    this.logger.error(exception.message, exception.stack);
  }

  async sendDiscordLog(req: Request, status: HttpStatus, exception: Error) {
    const referer = req.headers.referer || 'N/A';
    const platform = String(req.headers['sec-ch-ua-platform'] || 'N/A');

    const message = {
      content: `\`\`\`yaml
      \nMethod: ${req.method}
      \nPath: ${req.url}
      \nStatus: ${status}
      \nError: ${exception.message}
      \nStack: ${exception.stack}
      \nHeaders:\nReferer: ${referer}\nPlatform: ${platform}
      \nBody: ${JSON.stringify(req.body)}\n\`\`\``,
      username: `${envs.nodeEnv} - ${envs.frontPublicUrl}`,
    };

    try {
      await firstValueFrom(
        this.httpService.post(this.discordWebhookUrl, message),
      );
    } catch (error) {
      this.logger.error('Failed to send notification to Discord', error);
      this.logger.error({ message });
      this.logger.error({ exception });
    }
  }
}
