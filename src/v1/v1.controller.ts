import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { RouterService } from '../router/router.service';
import { WebhookService } from './webhook/webhook.service';
import { QuoteRequestDto } from './dto/quote-request.dto';
import { TransactionRequestDto } from './dto/transaction-request.dto';
import { WebhookRegisterDto } from './dto/webhook-register.dto';
import { TokensQueryDto } from './dto/tokens-query.dto';

@ApiTags('v1')
@Controller('v1')
export class V1Controller {
  constructor(
    private readonly router: RouterService,
    private readonly webhookService: WebhookService,
  ) {}

  @Post('quote')
  @ApiOperation({
    summary: 'Get aggregated quotes',
    description:
      'Returns ranked swap/bridge routes from all providers (OneClick, Boltz)',
  })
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
  @ApiOperation({
    summary: 'Commit a transaction',
    description: 'Execute a selected route from a previous quote',
  })
  commitTransaction(@Body() dto: TransactionRequestDto) {
    return this.router.commitTransaction(dto.routeId);
  }

  @Get('status/:depositAddress')
  @ApiOperation({
    summary: 'Get transaction status',
    description: 'Check current status of a swap by deposit address or swap ID',
  })
  @ApiParam({
    name: 'depositAddress',
    description: 'Deposit address or Boltz swap ID',
  })
  getStatus(@Param('depositAddress') depositAddress: string) {
    return this.router.getStatus(depositAddress);
  }

  @Post('webhooks')
  @ApiOperation({
    summary: 'Register a webhook',
    description: 'Register a URL to receive transaction status updates',
  })
  registerWebhook(@Body() dto: WebhookRegisterDto) {
    this.webhookService.register(dto.url, dto.routeId, dto.secret);
    return { registered: true };
  }

  @Get('tokens')
  @ApiOperation({
    summary: 'List supported tokens',
    description:
      'Returns all tokens supported across providers, optionally filtered by chain',
  })
  getTokens(@Query() dto: TokensQueryDto) {
    return this.router.getTokens(dto.chainId);
  }

  @Get('chains')
  @ApiOperation({
    summary: 'List supported chains',
    description: 'Returns all blockchain networks supported by the aggregator',
  })
  getChains() {
    return this.router.getChains();
  }

  @Get('health')
  @ApiOperation({
    summary: 'Health check',
    description: 'Returns health status of each provider',
  })
  getHealth() {
    return this.router.getHealth();
  }
}
