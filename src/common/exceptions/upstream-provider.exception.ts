import { HttpException, HttpStatus } from '@nestjs/common';

export class UpstreamProviderException extends HttpException {
  constructor(
    provider: string,
    message: string,
    status: HttpStatus = HttpStatus.BAD_GATEWAY,
  ) {
    super(
      {
        statusCode: status,
        message: `[${provider}] ${message}`,
        provider,
      },
      status,
    );
  }
}
