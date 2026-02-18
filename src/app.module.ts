import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import oneclickConfig from './config/oneclick.config';
import aggregatorConfig from './config/aggregator.config';
import boltzConfig from './config/boltz.config';
import { BridgeModule } from './bridge/bridge.module';
import { V1Module } from './v1/v1.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [oneclickConfig, aggregatorConfig, boltzConfig],
    }),
    BridgeModule,
    V1Module,
  ],
})
export class AppModule {}
