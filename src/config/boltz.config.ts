import { registerAs } from '@nestjs/config';

export default registerAs('boltz', () => ({
  baseUrl: process.env.BOLTZ_API_BASE_URL ?? 'https://api.boltz.exchange',
  referralId: process.env.BOLTZ_REFERRAL_ID ?? 'beexo',
}));
