import { Injectable } from '@angular/core';

export interface BpViewHandoff {
  bp_id: any;
  openTab?: 'history';
}

@Injectable({
  providedIn: 'root'
})
export class BpViewHandoffService {
  private data: BpViewHandoff | null = null;

  set(data: BpViewHandoff): void {
    this.data = data;
  }

  consume(): BpViewHandoff | null {
    const d = this.data;
    this.data = null;
    return d;
  }
}