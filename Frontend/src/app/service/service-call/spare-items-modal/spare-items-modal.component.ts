import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';
import { UserAccessService } from 'src/app/_services/user-access.service';



export interface WarehouseOption {
  id: string;
  name: string;
}

export interface SpareRow {
  id: string;
  s_no: string;
  type: number;
  total: number;
  item_id: string;
  item_no: string;
  item_name: string;
  qty: number | string;
  warehouse_id: string;
  warehouse_name: string;
  unit_cost: number;
  cost: number;
  stock_options?: any[];
  status?: string;
  saved_despatched?: boolean;
  warranty_type?: string;
  warranty_type_name?: string;
  warranty_end_date?: string;
}

@Component({
  selector: 'app-spare-items-modal',
  templateUrl: './spare-items-modal.component.html',
})
export class SpareItemsModalComponent implements OnInit {

  @Input() modalRef: any;
  @Input() serviceCallId!: number;
  @Input() lineItem: any = {};
  @Input() lineIndex!: number;

  @Output() spareItemsSaved = new EventEmitter<{
    index: number;
    spare_rows: SpareRow[];
    total_cost: number;
  }>();

  rows: SpareRow[] = [];
  warehouses: WarehouseOption[] = [];
  statusOptions: string[] = ['Out of Stock', 'Despatched'];
  canDownload = false;

  constructor(private mService: NgbModal, private apiService: ApiService, private toastr: ToastrService, private loadingService: LoadingService,
    private userAccessService: UserAccessService,
  ) { }

  ngOnInit(): void {
    console.log('serviceCallId received:', this.serviceCallId, typeof this.serviceCallId);
    this.loadWarehouses();
    // The "4th icon" in the Service Call screen's permission settings is View
    const menuId = this.userAccessService.getMenuIdByTitle('Service Call');
    const permissions: any = this.userAccessService.getPermissionForMenu(menuId);
    this.canDownload = !!permissions?.is_view;
    if (this.serviceCallId) {
      this.retrieveSpareItems();
    } else {
      const existing: SpareRow[] = this.lineItem?.spare_rows;
      this.rows = existing && existing.length
        ? JSON.parse(JSON.stringify(existing))
        : [this.createEmptyRow(1)];
      this.addRowIfNeeded();
    }
    this.rows.forEach((row) => {
  if (row.type) this.onTypeChange(row);
  this.recalcRow(row);
});
  }

  private retrieveSpareItems() {
    this.loadingService?.show();
    this.apiService.get(`service-call/spare-items/${this.serviceCallId}`).subscribe({
      next: (response: any) => {
        const existing: SpareRow[] = response?.data || [];
        this.rows = existing && existing.length
          ? JSON.parse(JSON.stringify(existing))
          : [this.createEmptyRow(1)];
        // Lock from the saved status only, so a row changed to Despatched in this session stays editable until saved
        this.rows.forEach((row) => {
          row.saved_despatched = String(row?.status ?? '').trim().toLowerCase() === 'despatched';
          this.recalcRow(row);
        });
        this.renumber();
        this.addRowIfNeeded();
        this.loadingService?.hide();
      },
      error: (error) => {
        console.error('Error retrieving spare items:', error);
        this.toastr.error('Failed to load spare items', 'Error');
        this.rows = [this.createEmptyRow(1)];
        this.loadingService?.hide();
      }
    });
    this.rows.forEach((row) => {
  if (row.type) this.onTypeChange(row);
  this.recalcRow(row);
});
  }

  private loadWarehouses() {
    this.apiService.get('warehouses/getDropdownData').subscribe({
      next: (res) => {
        this.warehouses = (res?.data?.location_list || []).map((w: any) => ({
          id: w.id,
          name: w.name,
        }));
        console.log('Loaded warehouses:', this.warehouses);
      },
      error: (err) => console.error('Failed to load warehouses', err),
    });
  }

  get showStatusColumn(): boolean {
    return !!this.serviceCallId;
  }

  onWarehouseChange(row: SpareRow) {
    const found = this.warehouses.find((w) => String(w.id) === String(row.warehouse_id));
    const matchedStock = row.stock_options?.find((s: any) => String(s.warehouse_id) === String(row.warehouse_id));

    row.warehouse_name = found?.name || '';
    row.cost = matchedStock?.item_cost ?? row.cost;
    this.recalcRow(row);
  }

  onStatusChange(row: SpareRow) {

    console.log(`Row ${row.s_no} status changed to`, row.status);
  }

  get spareAllowed(): boolean {
    return this.lineItem?.motor_Spare_request == 1 || this.lineItem?.other_parts_Spare_request == 1 || this.lineItem?.motor_Spare_request == '1' || this.lineItem?.other_parts_Spare_request == '1';
  }

  get isEditMode(): boolean {
    return !!this.serviceCallId;
  }

  // A spare line is locked only once it has been despatched
  isRowLocked(row: SpareRow): boolean {
    return !!row?.saved_despatched;
  }

  onCostChange(row: SpareRow) {
    row.cost = Number(row.cost) || 0;
  }

  private createEmptyRow(sNo: number): SpareRow {
    return {
      id: '',
      s_no: sNo.toString(),
      type: null as any,          // start empty so user must choose
      item_id: '',
      item_no: '',
      item_name: '',
      qty: '',
      status: '',
      warehouse_id: '',
      warehouse_name: '',
      unit_cost: 0,
      cost: 0,
      total: 0,
      warranty_type: '',
      warranty_type_name: '',
      warranty_end_date: '',
    };
  }

  onTypeChange(row: SpareRow) {
    const item = this.lineItem || {};

    if (Number(row.type) === 1) {
      // Motor
      row.warranty_type = this.normalizeWarrantyType(item.motor_warranty_type);
      row.warranty_end_date = item.motor_warranty_period_end_date || '';
    } else if (Number(row.type) === 2) {
      // Other Parts
      row.warranty_type = this.normalizeWarrantyType(item.other_parts_warranty_type);
      row.warranty_end_date = item.other_parts_warranty_period_end_date || '';
    } else {
      row.warranty_type = '';
      row.warranty_end_date = '';
    }

    row.warranty_type_name =
      row.warranty_type === '1' ? 'In Warranty' :
        row.warranty_type === '2' ? 'Out Warranty' : '';

    this.recalcRow(row);
  }

  // Backend may return warranty_type as a number (e.g. a saved record reopened
  // in edit mode); always normalize to the '1'/'2' string the modal compares against.
  private normalizeWarrantyType(value: any): string {
    if (value === null || value === undefined || value === '') return '2';
    return String(value);
  }

  private renumber() {
    this.rows.forEach((r, i) => (r.s_no = (i + 1).toString()));
  }

  private addRowIfNeeded() {
    const last = this.rows[this.rows.length - 1];
    const lastFilled = last && last.item_no;
    if (lastFilled) {
      this.rows.push(this.createEmptyRow(this.rows.length + 1));
    }
  }

  removeRow(index: number) {
    this.rows.splice(index, 1);
    if (!this.rows.length) {
      this.rows.push(this.createEmptyRow(1));
    }
    this.renumber();
  }

  openItemPicker(index: number) {
    if (this.isRowLocked(this.rows[index])) {
      return;
    }

    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.type = 'GetAllSpareItemDetails';

    modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
      if (!selectedItems?.length) {
        modalRef.close();
        return;
      }
      selectedItems.forEach((sel, offset) => {
        let row: SpareRow;
        if (offset === 0) {
          row = this.rows[index];
        } else {
          row = this.createEmptyRow(this.rows.length + 1);
          this.rows.push(row);
        }

        const stock = sel.warehouse_stocks?.[0] ?? {};
        const unitCost = stock.item_cost ?? sel.item_cost ?? 0;
        const whName = stock.warehouse_name ?? sel.warehouse_name ?? '';
        const whId = stock.warehouse_id ?? sel.warehouse_id ?? '';

        row.item_id = sel.item_id || sel.id || '';
        row.item_no = sel.item_no || sel.code || '';
        row.item_name = sel.item_name || sel.name || sel.description || '';
        row.cost = unitCost;
        row.warehouse_id = whId;
        row.warehouse_name = whName;
        row.stock_options = sel.warehouse_stocks || [];
        row.status = '';
        if (!row.qty) row.qty = 1;
        if (!row.type) {
          // default: if motor spare requested use Motor, else Other Parts
          if (this.lineItem?.motor_Spare_request == 1 || this.lineItem?.motor_Spare_request == '1') {
            row.type = 1;
          } else if (this.lineItem?.other_parts_Spare_request == 1 || this.lineItem?.other_parts_Spare_request == '1') {
            row.type = 2;
          }
        }
        this.onTypeChange(row);
        this.recalcRow(row);
      });

      this.addRowIfNeeded();
      modalRef.close();
    });
  }

  recalcRow(row: SpareRow) {
    row.total = (Number(row.qty) || 0) * (Number(row.cost) || 0);

    // Only default a brand-new, not-yet-saved line to Despatched once the item
    // + qty are filled. A row already saved (has an id) keeps its real recorded
    // status — it must not flip to Despatched just by reopening the record,
    // before an actual Spare Delivery has been done for it.
    if (!row.id && row.item_no && Number(row.qty) > 0 && !row.status) {
      row.status = 'Despatched';
    }
  }

  get totalQty(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  }

  get totalCost(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  }

  save() {
    const cleanRows = this.rows.filter((r) => r.item_no);
    if (this.serviceCallId) {
      this.saveSpareItemsToServiceCall(cleanRows);
    } else {
      this.spareItemsSaved.emit({
        index: this.lineIndex,
        spare_rows: cleanRows,
        total_cost: this.totalCost,
      });

      this.modalRef.close();
    }
  }

  // private saveSpareItemsToServiceCall(cleanRows: any[]) {
  //   this.loadingService?.show(); 

  //   // const payload = {
  //   //   service_call_id: this.serviceCallId,
  //   //   line_index: this.lineIndex,
  //   //   equipment_id: this.lineItem.id,
  //   //   spare_rows: cleanRows
  //   //   // motor_total: this.totalMotorCost,
  //   //   // other_total: this.totalOtherCost
  //   // };

  //   this.apiService.get(`service-call/spare-items/${this.serviceCallId}`).subscribe({
  //     next: (response) => {
  //       if (response.status === 'success') {
  //         this.toastr.success('Spare items saved successfully', 'Success');
  //         // Emit event to update parent
  //         this.spareItemsSaved.emit({
  //           index: this.lineIndex,
  //           spare_rows: cleanRows,
  //           total_cost: this.totalCost,
  //         });
  //         this.modalRef.close();
  //       } else {
  //         this.toastr.error(response.message || 'Failed to save spare items', 'Error');
  //       }
  //       this.loadingService?.hide();
  //     },
  //     error: (error) => {
  //       console.error('Error saving spare items:', error);
  //       this.toastr.error('Failed to save spare items', 'Error');
  //       this.loadingService?.hide();
  //     }
  //   });
  // }

  private saveSpareItemsToServiceCall(cleanRows: any[]) {
    this.loadingService?.show();

    const payload = {
      service_call_id: this.serviceCallId,
      line_index: this.lineIndex,
      equipment_id: this.lineItem.id,
      spare_rows: cleanRows,
      total_cost: this.totalCost,
    };

    this.apiService.post(`service-call/spare-items/add`, payload).subscribe({
      next: (response: any) => {
        if (response.status === 'success') {
          this.toastr.success('Spare items saved successfully', 'Success');
          this.spareItemsSaved.emit({
            index: this.lineIndex,
            spare_rows: cleanRows,
            total_cost: this.totalCost,
          });
          this.modalRef.close();
        } else {
          this.toastr.error(response.message || 'Failed to save spare items', 'Error');
        }
        this.loadingService?.hide();
      },
      error: (error) => {
        console.error('Error saving spare items:', error);
        this.toastr.error('Failed to save spare items', 'Error');
        this.loadingService?.hide();
      }
    });
  }
  cancel() {
    this.modalRef.close();
  }

  downloadPDF() {
    if (!this.serviceCallId) return;
    this.apiService.post('common/generateSpareItemsPDF', { document_id: Number(this.serviceCallId) }, { responseType: 'blob' })
      .subscribe({
        next: (response: any) => {
          const blob = new Blob([response], { type: 'application/pdf' });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `spare-items-${this.serviceCallId}.pdf`;
          link.click();
          window.URL.revokeObjectURL(url);
        },
        error: () => this.toastr.error('Failed to generate Spare Items PDF', 'Error')
      });
  }
}