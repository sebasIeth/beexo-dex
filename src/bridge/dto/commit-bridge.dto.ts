import { IsIn, IsInt, IsISO8601, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CommitBridgeDto {
  @IsString()
  @IsNotEmpty()
  originAsset!: string;

  @IsString()
  @IsNotEmpty()
  destinationAsset!: string;

  @IsString()
  @IsNotEmpty()
  amount!: string;

  @IsString()
  @IsNotEmpty()
  refundTo!: string;

  @IsString()
  @IsNotEmpty()
  recipient!: string;

  @IsISO8601()
  @IsNotEmpty()
  deadline!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  slippageTolerance?: number;

  @IsOptional()
  @IsIn(['EXACT_INPUT', 'EXACT_OUTPUT', 'FLEX_INPUT', 'ANY_INPUT'])
  swapType?: string;

  @IsOptional()
  @IsIn(['ORIGIN_CHAIN', 'INTENTS'])
  depositType?: string;

  @IsOptional()
  @IsIn(['ORIGIN_CHAIN', 'INTENTS'])
  refundType?: string;

  @IsOptional()
  @IsIn(['DESTINATION_CHAIN', 'INTENTS'])
  recipientType?: string;
}
