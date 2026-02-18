import { HttpException, HttpStatus } from '@nestjs/common';
import { AxiosError } from 'axios';

export class OneClickApiException extends HttpException {
  constructor(error: AxiosError<{ message?: string }>) {
    const upstream = error.response;

    let status: HttpStatus;
    let message: string;

    if (upstream) {
      message = upstream.data?.message ?? error.message;

      switch (upstream.status) {
        case 400:
          status = HttpStatus.BAD_REQUEST;
          break;
        case 401:
        case 403:
          status = HttpStatus.BAD_GATEWAY;
          message = 'Upstream authentication failed';
          break;
        default:
          status = HttpStatus.BAD_GATEWAY;
          break;
      }
    } else {
      status = HttpStatus.BAD_GATEWAY;
      message = error.message ?? 'Upstream service unavailable';
    }

    super({ statusCode: status, message }, status);
  }
}
