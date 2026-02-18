import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';

import { RouterService } from '../router/router.service';
import { WebhookService } from './webhook/webhook.service';
import { QuoteRequestDto } from './dto/quote-request.dto';
import { TransactionRequestDto } from './dto/transaction-request.dto';
import { WebhookRegisterDto } from './dto/webhook-register.dto';
import { TokensQueryDto } from './dto/tokens-query.dto';

@Controller('v1')
export class V1Controller {
  constructor(
    private readonly router: RouterService,
    private readonly webhookService: WebhookService,
  ) {}

  @Post('quote')
  getQuote(@Body() dto: QuoteRequestDto) {
    return this.router.getQuotes({
      fromChainId: dto.fromChainId,
      toChainId: dto.toChainId,
      fromTokenAddress: dto.fromTokenAddress,
      toTokenAddress: dto.toTokenAddress,
      fromAmount: dto.fromAmount,
      fromAddress: dto.fromAddress,
      toAddress: dto.toAddress,
      slippageBps: dto.slippageBps ?? 100,
    });
  }

  @Post('transaction')
  commitTransaction(@Body() dto: TransactionRequestDto) {
    return this.router.commitTransaction(dto.routeId);
  }

  @Get('status/:depositAddress')
  getStatus(@Param('depositAddress') depositAddress: string) {
    return this.router.getStatus(depositAddress);
  }

  @Post('webhooks')
  registerWebhook(@Body() dto: WebhookRegisterDto) {
    this.webhookService.register(dto.url, dto.routeId, dto.secret);
    return { registered: true };
  }

  @Get('tokens')
  getTokens(@Query() dto: TokensQueryDto) {
    return this.router.getTokens(dto.chainId);
  }

  @Get('chains')
  getChains() {
    return this.router.getChains();
  }

  @Get('health')
  getHealth() {
    return this.router.getHealth();
  }
}
