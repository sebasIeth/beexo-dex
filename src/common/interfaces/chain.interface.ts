export interface Chain {
  id: number;
  name: string;
  nativeToken: string;
  explorerUrl: string;
  status: 'active' | 'degraded' | 'down';
}
