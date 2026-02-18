import { Module } from '@nestjs/common';

import { RouterModule } from '../router/router.module';
import { WebhookModule } from './webhook/webhook.module';
import { V1Controller } from './v1.controller';

@Module({
  imports: [RouterModule, WebhookModule],
  controllers: [V1Controller],
})
export class V1Module {}
