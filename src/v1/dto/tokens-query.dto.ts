import { IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class TokensQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  chainId?: number;
}
