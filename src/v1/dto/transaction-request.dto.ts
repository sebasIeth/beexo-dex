import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TransactionRequestDto {
  @ApiProperty({
    example: 'boltz:abc123',
    description: 'Route ID from a previous quote response',
  })
  @IsString()
  @IsNotEmpty()
  routeId!: string;
}
