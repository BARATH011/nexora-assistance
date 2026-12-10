import { Component, Input, OnChanges, OnInit, SimpleChanges, ViewChild, NgZone } from '@angular/core';
import { NgForm } from '@angular/forms';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';

import { ApiService } from 'src/app/_services/api.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { UsersService } from 'src/app/_services/users.service';
import { ModalService } from 'src/app/_services/modal.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindServiceCallComponent } from '../../service-call/find-service-call/find-service-call.component';
import { BatchesSelectionComponent } from 'src/app/masters/items/batches-selection/batches-selection.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { CopyToService, CopyToOption } from 'src/app/_services/copy-to.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddSpareInvoiceComponent } from '../../spare-invoice/add-spare-invoice/add-spare-invoice.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

interface SpareDeliveryRow {
  id: any;
  item_id: any;
  item_no: string;
  item_name: string;
  quantity: number;
  uom_code: any;
  warehouse_id: any;
  warehouse_stocks?: any[];
  selected_warehouse_stock?: number;
  selected_warehouse_name?: string;
  item_cost: number;
  warranty_type?: any;
  warranty_type_name?: string;
  cost_center_id?: any;
  remarks?: string;
  base_type?: string;
  base_id?: any;
  base_line_id?: any;
  is_deleted?: boolean;
  manage_itemby_id?: any;
  unique_id?: string;
  batches_setup?: any;
  // Present only for lines sourced from a service call demand line —
  // used to cap partial-delivery quantity and show the original request.
  requested_qty?: number;
  delivered_qty?: number;
  remaining_qty?: number;
  original_item_no?: string;
  original_item_name?: string;
}

@Component({
  selector: 'app-add-spare-delivery',
  templateUrl: './add-spare-delivery.component.html',
  styleUrls: ['./add-spare-delivery.component.scss']
})
export class AddSpareDeliveryComponent implements OnInit, OnChanges {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;

  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() modalRef?: any;
  @Input() viewMode = false;

  EDITABLE = ['Open'];
  types = 'spare_delivery';

  editMode = false;
  loading = false;
  isProcessingSave = false;
  btnName = 'Save';
  current_date: any = new Date().toISOString().slice(0, 10);
  login_user: any = {};
  branchshowroom_list: any;
  warehouse_list: any[] = [];
  item_list: any[] = [];
  uom_group_list: any[] = [];
  sales_emp_list: any[] = [];
  cost_center_list: any[] = [];
  engineer_list: any[] = [];
  copyToOptionList: CopyToOption[] = [];


  delivery_mode_list = [
    { id: 'Courier', name: 'Courier' },
    { id: 'Employee', name: 'Service Employee' }
  ];

  model: any = {
    id: '',
    delivery_no: '',
    status: 'Open',
    delivery_date: this.current_date,
    posting_date: this.current_date,
    customer_id: '',
    customer: null,
    name: '',
    mobile_num: '',
    email_id: '',
    document_date: this.current_date,
    contact_person_id: '',
    bp_project_id: '',
    sales_emp_id: '',
    owner_id: '',
    branch_id: '',
    branch_showroom_id: '',
    service_call_id: '',
    service_call_no: '',
    delivery_mode: '',
    courier_name: '',
    courier_tracking_no: '',
    handed_over_date: '',
    employee_id: '',
    employee_name: '',
    received_by: '',
    remarks: '',
    narration: '',
    items: [this.createEmptyRow(1)]
  };

  constructor(
    private apiService: ApiService,
    private alertService: AlertService,
    private tabService: TabService,
    private loadingService: LoadingService,
    private userService: UsersService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private modalService: ModalService,
    private copyToService: CopyToService,
    private userAccessService: UserAccessService,
    private contextMenuService: ContextmenuService,
    private ngZone: NgZone,
  ) { }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('spare_delivery', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('spare_delivery', this.model);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, 'sparedelivery', this.model.id, () => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, 'sparedelivery', this.model.id, () => { });
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap('spare_delivery', this.model.id, 'service');
        break;
    }
  }

  viewLogs(): void {
    this.modalService.viewDocumentLog('sparedelivery', this.model.id);
  }

  ngOnInit() {
    this.login_user = this.userService.getEmpDetails?.() || {};
    this.model.owner_id = this.model.owner_id || this.login_user?.id;
    this.buildCopyToOptions();
    this.getDropdownData();
    this.tabService.changeFormMenuType?.(this);
    console.log('AddSpareDeliveryComponent initialized with itemId:', this.itemId, 'viewMode:', this.viewMode);
    if (this.modalRef && this.itemId) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    }
    this.consumeCopyToSeed();
  }

  setupAddMode() {
    this.editMode = true;
    this.btnName = 'Save';
    this.model = {
      ...this.model,
      id: '',
      status: 'Open',
      delivery_no: '',
      delivery_date: this.current_date,
      posting_date: this.current_date,
      document_date: this.current_date,
      owner_id: this.login_user?.id,
      items: [this.createEmptyRow(1)]
    };
    this.getNextDocNo();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] && this.itemId && !this.modalRef) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    }
  }

  get canEdit(): boolean {
    return !this.viewMode && (!this.model.status || this.EDITABLE.includes(this.model.status));
  }

  get is_disabled(): boolean {
    return !this.canEdit;
  }

  get generalFieldsDisabled(): boolean {
    return this.is_disabled;
  }

  searchIconActive = false;

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  // Dispatcher the template's search-icon buttons call by field name
  openAddModal(type: string, index: any = '') {
    if (type === 'customer') {
      this.openCustomerModal();
    }
  }

  viewCustomerDetails(): void {
    if (!this.model.customer_id) {
      this.alertService.showAlert('Warning', 'No customer selected to view.', 'warning');
      return;
    }
    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });
    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }

  setupViewMode(itemId: number) {
    this.editMode = true;
    this.viewMode = true;
    this.title = 'View Spare Delivery';
    this.getItemData(itemId);
  }

  setupEditMode(itemId: number) {
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(itemId);
  }

  private getDropdownData() {
    this.apiService.get('sparedelivery/getDropdownData').subscribe({
      next: (data) => {
        const d = data.data || {};
        this.warehouse_list = d.warehouse_list || [];
        this.item_list = d.item_list || [];
        this.uom_group_list = d.uom_group_list || [];
        this.sales_emp_list = d.sales_emp_list || [];
        this.cost_center_list = d.cost_center_list || [];
        this.engineer_list = d.engineer_list || [];
        this.branchshowroom_list = d?.branchshowroom_list;
      },
      error: (err) => console.error('Failed to load dropdown data', err)
    });
  }

  private getNextDocNo() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId }).subscribe({
      next: (data) => {
        // delivery_no is assigned by the server on save from Document Numbering;
        // this is only shown as a preview on the Add screen.
        if (data?.data) this.model.delivery_no = data.data;
      },
      error: () => { }
    });
  }

  private getItemData(itemId: number) {
    this.loadingService?.show();
    this.apiService.get('sparedelivery/' + itemId).subscribe({
      next: (data) => {
        const responseData = data.data;
        this.model = {
          ...this.model,
          ...responseData,
          items: (responseData.items && responseData.items.length)
            ? responseData.items.map((it: any) => ({
              ...it,
              quantity: parseFloat(it.quantity) || 0,
              item_cost: parseFloat(it.item_cost) || 0,
              selected_warehouse_name: it.warehouse_name || it.warehouse_name_master || '',
              unique_id: it.unique_id || this.genUniqueId()
            }))
            : [this.createEmptyRow(1)]
        };
        this.initializeContextMenus();
        this.loadingService?.hide();
      },
      error: (error) => {
        console.error('Error fetching spare delivery:', error);
        this.toastr.error('Failed to load spare delivery', 'Error');
        this.loadingService?.hide();
      }
    });
  }

  private createEmptyRow(sNo: number): SpareDeliveryRow {
    return {
      id: '',
      item_id: '',
      item_no: '',
      item_name: '',
      quantity: 0,
      uom_code: '',
      warehouse_id: '',
      warehouse_stocks: [],
      selected_warehouse_stock: 0,
      selected_warehouse_name: '',
      item_cost: 0,
      warranty_type: null,
      warranty_type_name: '',
      cost_center_id: null,
      remarks: '',
      base_type: '',
      base_id: '',
      base_line_id: '',
      is_deleted: false,
      manage_itemby_id: null,
      unique_id: this.genUniqueId(),
      batches_setup: null
    };
  }

  private genUniqueId(): string {
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Default batch-selection shape BatchesSelectionComponent expects for a row
  private emptyBatchesSetup(row: SpareDeliveryRow): any {
    return {
      id: row.id || '',
      unique_id: row.unique_id,
      doc_no: this.model.delivery_no || 'New',
      item_id: row.item_id,
      item_no: row.item_no,
      item_name: row.item_name,
      quantity: row.quantity,
      warehouse_id: row.warehouse_id,
      warehouse_code: '',
      warehouse_name: row.selected_warehouse_name || '',
      total_needed: row.quantity,
      total_created: 0,
      remaining_qty: row.quantity,
      is_selected: true,
      unit_price: row.item_cost,
      selectedSerialBatch: row.batches_setup?.selectedSerialBatch || []
    };
  }

  isBatchManaged(row: SpareDeliveryRow): boolean {
    return row.manage_itemby_id == 3;
  }

  selectedBatchCount(row: SpareDeliveryRow): number {
    return row.batches_setup?.selectedSerialBatch?.length || 0;
  }

  openBatchSelection(row: SpareDeliveryRow) {
    if (!this.canEdit) return;
    this.openBatchSelectionForRows([row]);
  }

  // Opens one Batch Selection modal listing every row passed in. onComplete
  // fires only once the user actually submits selections inside that modal
  // (not on dismiss/cancel) — used to gate Save until batches are allocated.
  private openBatchSelectionForRows(rows: SpareDeliveryRow[], onComplete?: () => void) {
    if (!rows.length) return;
    rows.forEach((row) => {
      if (!row.unique_id) row.unique_id = this.genUniqueId();
    });

    const modalOptions: NgbModalOptions = { backdrop: 'static', keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(BatchesSelectionComponent, modalOptions);
    modalRef.componentInstance.itemId = rows.map((row) => this.emptyBatchesSetup(row));
    modalRef.componentInstance.parent_id = this.model.delivery_no || 'New';
    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe((batchItems: any[]) => {
      batchItems.forEach((updated: any) => {
        const row = rows.find((r) => r.unique_id === updated.unique_id);
        if (row) row.batches_setup = { ...updated };
      });
      if (onComplete) onComplete();
    });
  }

  addInput() {
    if (this.viewMode) return;
    const lastRow = this.model.items[this.model.items.length - 1];
    if (!lastRow || lastRow.item_no) {
      this.model.items.push(this.createEmptyRow(this.model.items.length + 1));
    }
  }

  removeItem(index: number) {
    this.model.items.splice(index, 1);
    if (!this.model.items.length) {
      this.model.items.push(this.createEmptyRow(1));
    }
    this.model = { ...this.model };
  }

  recalcRow(row: SpareDeliveryRow) {
    // Nothing money-wise to total — a delivery just moves quantity, not value.
  }

  get totalQty(): number {
    return (this.model.items || []).reduce((sum: number, r: any) => sum + (Number(r.quantity) || 0), 0);
  }

  onWarehouseChange(row: SpareDeliveryRow) {
    const stock = row.warehouse_stocks?.find((s: any) => String(s.warehouse_id) === String(row.warehouse_id));
    row.selected_warehouse_name = stock?.warehouse_name || '';
    row.item_cost = stock?.item_cost ?? row.item_cost;
  }

  onDeliveryModeChange() {
    if (this.model.delivery_mode === 'Courier') {
      this.model.employee_id = '';
      this.model.employee_name = '';
    } else if (this.model.delivery_mode === 'Employee') {
      this.model.courier_name = '';
      this.model.courier_tracking_no = '';
    }
  }

  // ==================== CUSTOMER PICKER ====================
  openCustomerModal() {
    if (!this.canEdit) return;
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.model.customer = item;
      this.model.customer_id = item.id;
      this.model.name = item.name;

      const defaultContact = item.contactPersons?.find((p: any) => p.is_default === 1) || item.contactPersons?.[0];
      if (defaultContact) {
        this.model.contact_person_id = defaultContact.id;
        this.model.mobile_num = defaultContact.mobile || '';
        this.model.email_id = defaultContact.email || '';
      }
      this.model.mobile_num = item.mobile || '';
      modalRef.close();
    });
  }

  // ==================== EMPLOYEE PICKER (delivery carrier) ====================
  openEmployeeModal() {
    if (!this.canEdit) return;
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.method = "Engineer";
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.model.employee_id = item.id;
      this.model.employee_name = item.name || item.emp_name;
      modalRef.close();
    });
  }

  // ==================== MANUAL ITEM PICKER ====================
  openItemsModal(index: any = '') {
    if (!this.canEdit) return;
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
      this.handleSelectedItems(selectedItems, index);
      modalRef.close();
    });
  }

  private handleSelectedItems(selectedItems: any[], index: any) {
    if (!selectedItems?.length) return;

    let targetIndex = index;
    if (index === '' || index === undefined) {
      const emptyRowIndex = this.model.items.findIndex((i: any) => !i.item_no);
      targetIndex = emptyRowIndex !== -1 ? emptyRowIndex : this.model.items.length;
    }

    selectedItems.forEach((sel, offset) => {
      const itemIndex = targetIndex + offset;
      if (itemIndex >= this.model.items.length) {
        this.model.items.push(this.createEmptyRow(itemIndex + 1));
      }
      const row = this.model.items[itemIndex];
      const stock = sel.warehouse_stocks?.[0] ?? {};

      row.item_id = sel.id || sel.item_id;
      row.item_no = sel.item_no;
      row.item_name = sel.name || sel.item_name;
      row.uom_code = sel.uom_group_id || sel.uom_code || '';
      row.quantity = row.quantity || 1;
      row.warehouse_stocks = sel.warehouse_stocks || [];
      row.warehouse_id = stock.warehouse_id || '';
      row.selected_warehouse_name = stock.warehouse_name || '';
      row.item_cost = stock.item_cost ?? sel.item_cost ?? 0;
      row.manage_itemby_id = sel.manage_itemby_id;
      row.unique_id = row.unique_id || this.genUniqueId();
      row.batches_setup = null;
    });

    this.addInput();
    this.model = { ...this.model };
  }

  // ==================== COPY FROM SERVICE CALL ====================
  openServiceCallModal() {
    if (!this.canEdit) return;
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindServiceCallComponent, modalOptions);
    modalRef.componentInstance.customer_id = this.model.customer_id;
    modalRef.componentInstance.hideFullyDelivered = true;

    modalRef.componentInstance.selectedServiceCall.subscribe((serviceCall: any) => {
      this.applyServiceCallSelection(serviceCall, modalRef);
    });
  }

  // Shared by the "Copy From Service Call" modal above and the Copy To seed
  // consumed when this page is opened from a Service Call's "Copy To" button.
  private applyServiceCallSelection(serviceCall: any, modalRef: { close: () => void }) {
    this.model.service_call_id = serviceCall.id;
    this.model.service_call_no = serviceCall.service_call_num;
    this.model.customer_id = serviceCall.customer_id;
    this.model.customer = serviceCall.customer;
    this.model.name = serviceCall.customer_name;
    this.model.branch_showroom_id = serviceCall.customer?.branch_showroom_id || this.model.branch_showroom_id;

    if (serviceCall.customer?.sales_emp_id) {
      this.model.sales_emp_id = serviceCall.customer.sales_emp_id;
    }
    if (serviceCall.customer?.contactPersons?.length) {
      const defaultContact = serviceCall.customer.contactPersons.find((p: any) => p.is_default === 1);
      this.model.contact_person_id = defaultContact?.id || serviceCall.customer.contactPersons[0].id;
    }

    this.model.remarks = `Based on Service Call ${serviceCall.service_call_num}.\n`;

    // Each line here is tracked against its OWN service-call demand line
    // (not merged across equipment), so partial delivery and later
    // top-up deliveries can be totted up correctly, and so an item can be
    // substituted on a line without losing track of what was requested.
    this.loadingService?.show();
    this.apiService.get(`sparedelivery/remaining/${serviceCall.id}`).subscribe({
      next: (res: any) => {
        const allDemand: any[] = res?.data || [];
        const remaining = allDemand.filter((d: any) => (d.remaining_qty || 0) > 0);
        const alreadyFulfilled = allDemand.length - remaining.length;

        if (!allDemand.length) {
          this.alertService.showAlert('Warning', 'No spare items found on this service call.', 'warning');
          this.model = { ...this.model };
          modalRef.close();
          this.loadingService?.hide();
          return;
        }
        if (!remaining.length) {
          this.alertService.showAlert(
            'Info',
            'Every spare on this service call has already been fully delivered.',
            'info'
          );
          this.model = { ...this.model };
          modalRef.close();
          this.loadingService?.hide();
          return;
        }

        // Fetch each unique item's master detail, just to read manage_itemby_id
        // (batch-managed items need it to offer batch selection).
        const uniqueItemIds: any[] = Array.from(new Set(remaining.map((d: any) => d.item_id)));
        const detailRequests = uniqueItemIds.map((uid: any) =>
          this.apiService.get(`items/${uid}`).toPromise().catch(() => null)
        );

        Promise.all(detailRequests).then((responses: any[]) => {
          const detailMap = new Map<number, any>();
          responses.forEach((r, idx) => {
            if (r && r.status === 'success') detailMap.set(uniqueItemIds[idx], r.data);
          });

          this.model.items = remaining.map((demand: any) => {
            const detail = detailMap.get(demand.item_id);
            let warehouseStocks = this.warehouse_list.map((wh: any) => ({
              warehouse_id: wh.id,
              warehouse_name: wh.name,
              stock_available: 0,
              is_default: wh.id === demand.warehouse_id ? 1 : 0
            }));
            return {
              id: '',
              item_id: demand.item_id,
              item_no: demand.item_no,
              item_name: demand.item_name,
              quantity: demand.remaining_qty,
              uom_code: demand.uom_group_id || '',
              warehouse_id: demand.warehouse_id || '',
              warehouse_stocks: warehouseStocks,
              selected_warehouse_name: warehouseStocks.find((w: any) => w.warehouse_id == demand.warehouse_id)?.warehouse_name || '',
              item_cost: demand.cost || 0,
              warranty_type: demand.warranty_type ?? null,
              warranty_type_name: demand.warranty_type_name ?? null,
              cost_center_id: null,
              remarks: '',
              base_type: 'service_call',
              base_id: serviceCall.id,
              base_line_id: demand.id,
              is_deleted: false,
              manage_itemby_id: detail?.manage_itemby_id ?? null,
              unique_id: this.genUniqueId(),
              batches_setup: null,
              requested_qty: demand.requested_qty,
              delivered_qty: demand.delivered_qty,
              remaining_qty: demand.remaining_qty,
              original_item_no: demand.item_no,
              original_item_name: demand.item_name
            };
          });

          this.addInput();
          this.model = { ...this.model };
          const fulfilledNote = alreadyFulfilled > 0 ? ` (${alreadyFulfilled} already fully delivered)` : '';
          this.toastr.success(
            `Service Call ${serviceCall.service_call_num} linked — ${this.model.items.length - 1} spare item(s) to deliver${fulfilledNote}`
          );
          modalRef.close();
          this.loadingService?.hide();
        }).catch((err: any) => {
          console.error('Error fetching item details:', err);
          this.loadingService?.hide();
          this.toastr.error('Failed to load item details');
        });
      },
      error: (err: any) => {
        console.error('Error fetching remaining spare quantities:', err);
        this.loadingService?.hide();
        this.toastr.error('Failed to load remaining spare quantities');
      }
    });
  }

  // Service Call -> Copy To -> Spare Delivery
  private consumeCopyToSeed(): void {
    const seed = this.copyToService.consume('servicecall_to_sparedelivery');
    if (!seed) return;

    this.apiService.get('service-call/' + seed.sourceId).subscribe({
      next: (data: any) => {
        if (data?.data) this.applyServiceCallSelection(data.data, { close: () => { } });
      },
      error: () => this.toastr.error('Failed to load Service Call details', 'Error')
    });
  }

  get copyToOptions(): CopyToOption[] {
    const options: CopyToOption[] = [];
    if (this.userAccessService.canAddTo('Spare Invoice')) {
      options.push({ label: 'Spare Invoice', icon: 'feather icon-file-text', action: 'spare_invoice' });
    }
    return options;
  }

  private buildCopyToOptions(): void {
    const options: CopyToOption[] = [];
    if (this.userAccessService.canAddTo('Spare Invoice')) {
      options.push({ label: 'Spare Invoice', icon: 'feather icon-file-text', action: 'spare_invoice' });
    }
    this.copyToOptionList = options;
  }

  // onCopyTo(action: string): void {
  //   console.log('onCopyTo', action, 'inZone:', NgZone.isInAngularZone());
  //   this.ngZone.run(() => {
  //     if (action === 'spare_invoice') this.copyToSpareInvoice();
  //   });
  // }
  onCopyTo(action: string): void {
  if (action === 'spare_invoice') this.copyToSpareInvoice();
}
copyToSpareInvoice(): void {
  if (!this.model.id || !this.model.customer_id) {
    this.alertService.showAlert(
      'Cannot Copy',
      'Please save the Spare Delivery first before copying.',
      'warning'
    );
    return;
  }

  this.alertService.showConfirm(
    'Copy to Spare Invoice',
    `Are you sure you want to create a Spare Invoice from Spare Delivery #${this.model.delivery_no}?`
  ).then((result) => {
    if (!result.isConfirmed) return;

    this.copyToService.set({
      flowKey: 'sparedelivery_to_spareinvoice',
      sourceId: this.model.id,
      sourceDocNo: this.model.delivery_no
    });

    const menuId = this.userAccessService.getMenuIdByTitle('Spare Invoice');
    this.tabService.changeMenuType(
      'Add Spare Invoice',
      AddSpareInvoiceComponent,
      'service/spare-invoice/add',
      0,
      menuId
    );
    setTimeout(() => {
      this.tabService.closeTab(this.tabId);
    }, 300);
  });
}
  // copyToSpareInvoice(): void {
  //   console.log('copyToSpareInvoice start', this.model.id, this.model.customer_id);
  //   if (!this.model.id) {
  //     this.toastr.warning('Save the Spare Delivery before copying.', 'Not Saved');
  //     return;
  //   }
  //   if (!this.model.customer_id) {
  //     this.toastr.warning('Please select a Customer before copying.', 'No Customer');
  //     return;
  //   }

  //   this.alertService.showConfirm(
  //     'Copy to Spare Invoice',
  //     `Copy Spare Delivery #${this.model.delivery_no} to a new Spare Invoice?`
  //   ).then((result) => {
  //     console.log('confirm result', result, 'inZone:', NgZone.isInAngularZone());
  //     if (!result.isConfirmed) return;

  //     this.ngZone.run(() => {
  //       this.copyToService.set({
  //         flowKey: 'sparedelivery_to_spareinvoice',
  //         sourceId: this.model.id,
  //         sourceDocNo: this.model.delivery_no
  //       });

  //       // this.copyToService.set({
  //       //   flowKey: 'sparedelivery_to_spareinvoice',
  //       //   sourceId: this.model.id,
  //       //   sourceDocNo: this.model.delivery_no
  //       // });

  //       const menuId = this.userAccessService.getMenuIdByTitle('Spare Invoice');
  //       this.tabService.changeMenuType('Add Spare Invoice', AddSpareInvoiceComponent, 'service/spare-invoice/add', 0, menuId);
  //       setTimeout(() => {
  //         this.tabService.closeTab(this.tabId);
  //       }, 300);
  //     });
  //   });
  // }

  // ==================== SAVE ====================
  saveFormsubmit(f: NgForm) {
    if (this.viewMode || this.isProcessingSave) return;
    if (!this.validateForm()) return;

    // Batch-managed items: allocate now, before the save actually goes through
    const validItems = (this.model.items || []).filter((i: any) => i.item_no);
    const missingBatch = validItems.filter((i: any) => this.isBatchManaged(i) && !this.selectedBatchCount(i));
    if (missingBatch.length) {
      this.openBatchSelectionForRows(missingBatch, () => this.proceedToSave());
      return;
    }

    this.proceedToSave();
  }

  private proceedToSave() {
    this.isProcessingSave = true;
    const itemId = this.model.id;
    itemId ? this.updateItem() : this.saveItem();
  }

  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);
  }

  private validateForm(): boolean {
    if (!this.model.customer_id) {
      this.alertService.showAlert('Warning!', 'Customer is required.', 'warning');
      return false;
    }
    const validItems = (this.model.items || []).filter((i: any) => i.item_no);
    if (!validItems.length) {
      this.alertService.showAlert('Warning!', 'At least one spare item is required.', 'warning');
      return false;
    }
    const missingWarehouse = validItems.filter((i: any) => !i.warehouse_id);
    if (missingWarehouse.length) {
      this.alertService.showAlert('Warning!', 'Please select a warehouse for every item.', 'warning');
      return false;
    }
    const overDelivered = validItems.filter(
      (i: any) => i.remaining_qty != null && Number(i.quantity) > Number(i.remaining_qty)
    );
    if (overDelivered.length) {
      const names = overDelivered.map((i: any) => `${i.item_no} (max ${i.remaining_qty})`).join(', ');
      this.alertService.showAlert('Warning!', `Quantity exceeds what's left to deliver for: ${names}.`, 'warning');
      return false;
    }
    if (!this.model.delivery_mode) {
      this.alertService.showAlert('Warning!', 'Please select how this delivery will be sent.', 'warning');
      return false;
    }
    if (this.model.delivery_mode === 'Courier' && !this.model.courier_name) {
      this.alertService.showAlert('Warning!', 'Courier name is required.', 'warning');
      return false;
    }
    if (this.model.delivery_mode === 'Employee' && !this.model.employee_id) {
      this.alertService.showAlert('Warning!', 'Please select the service employee carrying the spares.', 'warning');
      return false;
    }
    return true;
  }

  private saveItem() {
    this.loadingService?.show();
    const payload = { ...this.model, items: this.model.items.filter((i: any) => i.item_no) };
    this.apiService.post('sparedelivery/add', payload).subscribe({
      next: (data) => this.handleSaveResponse(data),
      error: () => this.handleSaveError()
    });
  }

  private updateItem() {
    this.loadingService?.show();
    const payload = { ...this.model, items: this.model.items.filter((i: any) => i.item_no) };
    this.apiService.post('sparedelivery/update/' + this.model.id, payload).subscribe({
      next: (data) => this.handleSaveResponse(data),
      error: () => this.handleSaveError()
    });
  }

  private handleSaveResponse(data: any) {
    this.isProcessingSave = false;
    this.loadingService?.hide();
    if (data.status === 'success') {
      this.toastr.success(data.message || 'Spare Delivery saved', 'Success');
      this.back();
    } else {
      this.toastr.error(data.message || 'Failed to save spare delivery', 'Error');
    }
  }

  private handleSaveError() {
    this.isProcessingSave = false;
    this.loadingService?.hide();
    this.toastr.error('Error saving spare delivery', 'Error');
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  back() {
    if (this.modalRef) {
      this.modalRef.close();
      return;
    }
    this.tabService.back('service/spare-delivery', this.tabId);
  }
}
