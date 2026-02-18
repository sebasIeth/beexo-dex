import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

interface WebhookEntry {
  url: string;
  routeId: string;
  secret?: string;
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);
  private readonly hooks: WebhookEntry[] = [];

  constructor(private readonly httpService: HttpService) {}

  register(url: string, routeId: string, secret?: string): void {
    this.hooks.push({ url, routeId, secret });
  }

  async dispatch(
    routeId: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const matching = this.hooks.filter((h) => h.routeId === routeId);

    for (const hook of matching) {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (hook.secret) {
          headers['X-Webhook-Secret'] = hook.secret;
        }
        await firstValueFrom(
          this.httpService.post(hook.url, payload, { headers, timeout: 5000 }),
        );
      } catch (err) {
        this.logger.warn(`Webhook dispatch failed for ${hook.url}: ${err}`);
      }
    }
  }
}
