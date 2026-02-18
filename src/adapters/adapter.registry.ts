import { Injectable } from '@nestjs/common';

import { ProtocolAdapter } from './adapter.interface';
import { NearOneClickAdapter } from './near-oneclick/near-oneclick.adapter';
import { BoltzAdapter } from './boltz/boltz.adapter';

@Injectable()
export class AdapterRegistry {
  private readonly adapters: ProtocolAdapter[];

  constructor(nearAdapter: NearOneClickAdapter, boltzAdapter: BoltzAdapter) {
    this.adapters = [nearAdapter, boltzAdapter];
  }

  getAll(): ProtocolAdapter[] {
    return this.adapters;
  }

  getByName(name: string): ProtocolAdapter | undefined {
    return this.adapters.find((a) => a.name === name);
  }
}
