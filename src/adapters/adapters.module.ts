import { Module } from '@nestjs/common';

import { NearOneClickModule } from './near-oneclick/near-oneclick.module';
import { BoltzModule } from './boltz/boltz.module';
import { AdapterRegistry } from './adapter.registry';
import { NearOneClickAdapter } from './near-oneclick/near-oneclick.adapter';
import { BoltzAdapter } from './boltz/boltz.adapter';

@Module({
  imports: [NearOneClickModule, BoltzModule],
  providers: [
    {
      provide: AdapterRegistry,
      useFactory: (near: NearOneClickAdapter, boltz: BoltzAdapter) =>
        new AdapterRegistry(near, boltz),
      inject: [NearOneClickAdapter, BoltzAdapter],
    },
  ],
  exports: [AdapterRegistry],
})
export class AdaptersModule {}
