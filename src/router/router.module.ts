import { Module } from '@nestjs/common';

import { AdaptersModule } from '../adapters/adapters.module';
import { QuoteCacheService } from './quote-cache.service';
import { RouterService } from './router.service';

@Module({
  imports: [AdaptersModule],
  providers: [QuoteCacheService, RouterService],
  exports: [RouterService],
})
export class RouterModule {}
