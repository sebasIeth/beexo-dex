import { registerAs } from '@nestjs/config';

export default registerAs('oneclick', () => ({
  baseUrl: process.env.ONECLICK_API_BASE_URL ?? 'https://1click.chaindefuser.com',
  jwtToken: process.env.ONECLICK_JWT_TOKEN ?? '',
}));
