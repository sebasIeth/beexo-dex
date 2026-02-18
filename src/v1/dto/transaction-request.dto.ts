import { IsNotEmpty, IsString } from 'class-validator';

export class TransactionRequestDto {
  @IsString()
  @IsNotEmpty()
  routeId!: string;
}
