export interface OneClickToken {
  defuse_asset_id: string;
  blockchain: string;
  chain_name: string;
  asset_name: string;
  decimals: number;
  address?: string;
  icon?: string;
  [key: string]: unknown;
}
