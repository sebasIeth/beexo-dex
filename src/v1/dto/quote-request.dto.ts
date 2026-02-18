import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class QuoteRequestDto {
  @ApiProperty({
    example: 0,
    description: 'Source chain ID (0=Bitcoin, 30=Rootstock, 397=NEAR)',
  })
  @Type(() => Number)
  @IsInt()
  fromChainId!: number;

  @ApiProperty({ example: 30, description: 'Destination chain ID' })
  @Type(() => Number)
  @IsInt()
  toChainId!: number;

  @ApiProperty({
    example: 'BTC',
    description: 'Source token address or symbol',
  })
  @IsString()
  @IsNotEmpty()
  fromTokenAddress!: string;

  @ApiProperty({
    example: 'RBTC',
    description: 'Destination token address or symbol',
  })
  @IsString()
  @IsNotEmpty()
  toTokenAddress!: string;

  @ApiProperty({
    example: '100000',
    description: 'Amount in smallest unit (e.g. satoshis)',
  })
  @IsString()
  @IsNotEmpty()
  fromAmount!: string;

  @ApiProperty({
    example:
      '02a1633cafcc01ebfb6d78e39f687a1f0995c62fc95f51ead10a02ee0be551b5dc',
    description: 'Sender address or public key',
  })
  @IsString()
  @IsNotEmpty()
  fromAddress!: string;

  @ApiProperty({
    example: '0x1234567890abcdef1234567890abcdef12345678',
    description: 'Recipient address',
  })
  @IsString()
  @IsNotEmpty()
  toAddress!: string;

  @ApiPropertyOptional({
    example: 100,
    description: 'Slippage in basis points (default 100 = 1%)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  slippageBps?: number;
}
