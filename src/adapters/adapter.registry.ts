import { Injectable } from '@nestjs/common';

import { ProtocolAdapter } from './adapter.interface';
import { NearOneClickAdapter } from './near-oneclick/near-oneclick.adapter';

@Injectable()
export class AdapterRegistry {
  private readonly adapters: ProtocolAdapter[];

  constructor(nearAdapter: NearOneClickAdapter) {
    this.adapters = [nearAdapter];
  }

  getAll(): ProtocolAdapter[] {
    return this.adapters;
  }

  getByName(name: string): ProtocolAdapter | undefined {
    return this.adapters.find((a) => a.name === name);
  }
}
