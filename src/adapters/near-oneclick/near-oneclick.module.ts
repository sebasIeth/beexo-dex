import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';

import { NearOneClickAdapter } from './near-oneclick.adapter';
import { NearOneClickMapper } from './near-oneclick.mapper';

@Module({
  imports: [HttpModule.register({ timeout: 15_000 })],
  providers: [NearOneClickMapper, NearOneClickAdapter],
  exports: [NearOneClickAdapter],
})
export class NearOneClickModule {}
