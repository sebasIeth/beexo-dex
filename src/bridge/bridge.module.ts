import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';

import { BridgeController } from './bridge.controller';
import { BridgeService } from './bridge.service';

@Module({
  imports: [HttpModule.register({ timeout: 10_000 })],
  controllers: [BridgeController],
  providers: [BridgeService],
})
export class BridgeModule {}
