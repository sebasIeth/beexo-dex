import { Module } from '@nestjs/common';

import { NearOneClickModule } from './near-oneclick/near-oneclick.module';
import { AdapterRegistry } from './adapter.registry';
import { NearOneClickAdapter } from './near-oneclick/near-oneclick.adapter';

@Module({
  imports: [NearOneClickModule],
  providers: [
    {
      provide: AdapterRegistry,
      useFactory: (near: NearOneClickAdapter) => new AdapterRegistry(near),
      inject: [NearOneClickAdapter],
    },
  ],
  exports: [AdapterRegistry],
})
export class AdaptersModule {}
