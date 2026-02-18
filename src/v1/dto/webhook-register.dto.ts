import { IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';

export class WebhookRegisterDto {
  @IsUrl({ require_tld: false })
  @IsNotEmpty()
  url!: string;

  @IsString()
  @IsNotEmpty()
  routeId!: string;

  @IsOptional()
  @IsString()
  secret?: string;
}
