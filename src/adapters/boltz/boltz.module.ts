import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';

import { BoltzAdapter } from './boltz.adapter';
import { BoltzMapper } from './boltz.mapper';

@Module({
  imports: [HttpModule.register({ timeout: 15_000 })],
  providers: [BoltzMapper, BoltzAdapter],
  exports: [BoltzAdapter],
})
export class BoltzModule {}
