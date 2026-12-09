// src/app/_services/reconciliation-handoff.service.ts
import { Injectable } from '@angular/core';

export interface ReconciliationHandoff {
  bp_id: any;
  bp_type: string;
  bp_name: string;
}

@Injectable({ providedIn: 'root' })
export class ReconciliationHandoffService {
  private data: ReconciliationHandoff | null = null;

  set(data: ReconciliationHandoff): void {
    this.data = data;
  }

  // consume() clears it after reading so a later "blank" Add
  // doesn't accidentally reuse stale bp_id
  consume(): ReconciliationHandoff | null {
    const d = this.data;
    this.data = null;
    return d;
  }
}