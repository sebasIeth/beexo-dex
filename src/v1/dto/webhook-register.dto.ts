import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WebhookRegisterDto {
  @ApiProperty({
    example: 'https://myapp.com/webhook',
    description: 'URL to receive status updates',
  })
  @IsUrl({ require_tld: false })
  @IsNotEmpty()
  url!: string;

  @ApiProperty({
    example: 'boltz:abc123',
    description: 'Route ID to monitor',
  })
  @IsString()
  @IsNotEmpty()
  routeId!: string;

  @ApiPropertyOptional({
    example: 'my-secret',
    description: 'Secret for X-Webhook-Secret header',
  })
  @IsOptional()
  @IsString()
  secret?: string;
}
