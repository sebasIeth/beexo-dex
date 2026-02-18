import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { BridgeService } from './bridge.service';
import { GetQuoteDto } from './dto/get-quote.dto';
import { CommitBridgeDto } from './dto/commit-bridge.dto';

@ApiTags('bridge')
@Controller('bridge')
export class BridgeController {
  constructor(private readonly bridgeService: BridgeService) {}

  @Get('quote')
  @ApiOperation({ summary: 'Get a direct OneClick bridge quote' })
  getQuote(@Query() dto: GetQuoteDto) {
    return this.bridgeService.getQuote(dto);
  }

  @Post('commit')
  @ApiOperation({ summary: 'Commit a direct OneClick bridge transaction' })
  commitBridge(@Body() dto: CommitBridgeDto) {
    return this.bridgeService.commitBridge(dto);
  }

  @Get('tokens')
  @ApiOperation({ summary: 'List tokens available for direct bridge' })
  getTokens() {
    return this.bridgeService.getTokens();
  }
}
