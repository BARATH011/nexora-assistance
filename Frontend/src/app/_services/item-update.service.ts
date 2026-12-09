import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface ItemUpdatedPayload {
  item_id: number;
  item_no?: string;
  msdc?: string;              // Model No / Supplier Model field
  name?: string;               // item description/name
  item_group_id?: any;
  manufacturer_id?: any;
  p_prefered_vendor_id?: any;
}

@Injectable({ providedIn: 'root' })
export class ItemUpdateService {
  private itemUpdated$ = new Subject<ItemUpdatedPayload>();
  itemUpdated = this.itemUpdated$.asObservable();

  notifyItemUpdated(payload: ItemUpdatedPayload) {
    this.itemUpdated$.next(payload);
  }
}