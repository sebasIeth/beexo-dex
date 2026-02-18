import { Body, Controller, Get, Post, Query } from '@nestjs/common';

import { BridgeService } from './bridge.service';
import { GetQuoteDto } from './dto/get-quote.dto';
import { CommitBridgeDto } from './dto/commit-bridge.dto';

@Controller('bridge')
export class BridgeController {
  constructor(private readonly bridgeService: BridgeService) {}

  @Get('quote')
  getQuote(@Query() dto: GetQuoteDto) {
    return this.bridgeService.getQuote(dto);
  }

  @Post('commit')
  commitBridge(@Body() dto: CommitBridgeDto) {
    return this.bridgeService.commitBridge(dto);
  }

  @Get('tokens')
  getTokens() {
    return this.bridgeService.getTokens();
  }
}
