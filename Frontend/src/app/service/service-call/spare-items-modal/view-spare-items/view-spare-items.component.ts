import { Component, Input, OnInit } from '@angular/core';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';
import { WarehouseOption } from '../spare-items-modal.component';
import { UserAccessService } from 'src/app/_services/user-access.service';

export interface SpareRow {
  id: string;
  s_no: string;
  type: number;
  item_id: string;
  item_no: string;
  item_name: string;
  qty: number | string;
  warehouse_id: string;
  warehouse_name: string;
  unit_cost: number;
  cost: number;
  status?: string;
  warranty_type?: string;      
  warranty_type_name?: string; 
  warranty_end_date?: string;
}

@Component({
  selector: 'app-view-spare-items',
  templateUrl: './view-spare-items.component.html',
})
export class ViewSpareItemsComponent implements OnInit {

  @Input() modalRef: any;
  @Input() document_id!: number;   // set by ModalService.viewDocument()
  @Input() revision_id?: number;   // set by ModalService.viewRevisionDocument()

  rows: SpareRow[] = [];
  editMode = false;
    warehouses: WarehouseOption[] = [];
  canDownload = false;
  constructor(
    private apiService: ApiService,
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private userAccessService: UserAccessService,
  ) { }

  ngOnInit(): void {
    this.loadSpareItems();this.loadWarehouses();
    // The "4th icon" the Service Call screen's permission settings refer to is View
    const menuId = this.userAccessService.getMenuIdByTitle('Service Call');
    const permissions: any = this.userAccessService.getPermissionForMenu(menuId);
    this.canDownload = !!permissions?.is_view;
  }

  downloadPDF() {
    this.apiService.post('common/generateSpareItemsPDF', { document_id: Number(this.document_id) }, { responseType: 'blob' })
      .subscribe({
        next: (response: any) => {
          const blob = new Blob([response], { type: 'application/pdf' });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `spare-items-${this.document_id}.pdf`;
          link.click();
          window.URL.revokeObjectURL(url);
        },
        error: () => this.toastr.error('Failed to generate Spare Items PDF', 'Error')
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

   getWarehouseName(warehouseId: string): string {
    const warehouse = this.warehouses.find(w => w.id === warehouseId);
    return warehouse ? warehouse.name : '';
  }

  private loadSpareItems() {
    this.loadingService?.show();

    const url = this.revision_id
      ? `service-call/spare-items/${this.document_id}?revision_id=${this.revision_id}`
      : `service-call/spare-items/${this.document_id}`;

    this.apiService.get(url).subscribe({
      next: (response: any) => {
        this.rows = response?.data || [];
        this.loadingService?.hide();
      },
      error: (error) => {
        console.error('Error retrieving spare items:', error);
        this.toastr.error('Failed to load spare items', 'Error');
        this.loadingService?.hide();
      }
    });
  }

  get totalCost(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.cost) || 0), 0);
  }

  toggleEdit() {
    this.editMode = !this.editMode;
  }

  save() {
    this.loadingService?.show();
    this.apiService.post(`service-call/spare-items/${this.document_id}/update`, {
      spare_rows: this.rows,
    }).subscribe({
      next: (response: any) => {
        if (response.status === 'success') {
          this.toastr.success('Spare items updated', 'Success');
          this.editMode = false;
        } else {
          this.toastr.error(response.message || 'Update failed', 'Error');
        }
        this.loadingService?.hide();
      },
      error: (error) => {
        console.error('Error updating spare items:', error);
        this.toastr.error('Failed to update spare items', 'Error');
        this.loadingService?.hide();
      }
    });
  }

  close() {
    this.modalRef?.close();
  }
}