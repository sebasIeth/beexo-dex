import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class QuoteRequestDto {
  @Type(() => Number)
  @IsInt()
  fromChainId!: number;

  @Type(() => Number)
  @IsInt()
  toChainId!: number;

  @IsString()
  @IsNotEmpty()
  fromTokenAddress!: string;

  @IsString()
  @IsNotEmpty()
  toTokenAddress!: string;

  @IsString()
  @IsNotEmpty()
  fromAmount!: string;

  @IsString()
  @IsNotEmpty()
  fromAddress!: string;

  @IsString()
  @IsNotEmpty()
  toAddress!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  slippageBps?: number;
}
