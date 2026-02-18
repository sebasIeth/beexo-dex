import { IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class TokensQueryDto {
  @ApiPropertyOptional({
    example: 0,
    description: 'Filter tokens by chain ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  chainId?: number;
}
