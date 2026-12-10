import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { UsersService } from 'src/app/_services/users.service';
import { TabService } from 'src/app/_services/tab.service';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
@Component({
  selector: 'app-viewenquiry',
  templateUrl: './viewenquiry.component.html',
  styleUrl: './viewenquiry.component.scss',
  providers: [DecimalPipe],
})
export class ViewenquiryComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back(),
  };

  iconButtonConfig = [
    {
      name: 'Print',
      onclickevent: () => this.printRecord(),
    },
    {
      name: 'Excel',
      onclickevent: () => this.excelRecord(),
    },
    {
      name: 'PDF',
      onclickevent: () => this.viewReport(),
    },
    {
      name: 'Find',
      onclickevent: () => this.findRecord(),
    },
    {
      name: 'Add New',
      onclickevent: () => this.addNewRecord(),
    },
    {
      name: 'First Record',
      onclickevent: () => this.firstRecord(),
    },
    {
      name: 'Previous Record',
      onclickevent: () => this.previousRecord(),
    },
    {
      name: 'Next Record',
      onclickevent: () => this.nextRecord(),
    },
    {
      name: 'Last Record',
      onclickevent: () => this.lastRecord(),
    },
    {
      name: 'Duplicate',
      onclickevent: () => this.duplicateRecord(),
    },
    {
      name: 'Back',
      onclickevent: () => this.back(),
    },
  ];

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;

  fileUrl = DattaConfig.fileUrl;
  types = 'sales_enquiry';
  title: any = 'View Sales Enquiry';
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    customer: {},
    tele_caller: {},
    executive: {},
    items: [],
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() document_id: any = '';

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [
    { id: 'Item', name: 'Item' },
    { id: 'Service', name: 'Service' },
  ];
  fileExt: string = 'JPG, GIF, PNG, PDF';
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  cost_center_list: any = [];
  uom_group_list: any = [];
  tax_group_list: any = [];
  btnName: any = 'View Download PDF';
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  cost_center_id = 3;
  grandTotal: any;
  item_list: any;
  warehouse_list: any;
  default_branch_id: string;
  enable_branch: any;
  default_tax_code: string;
  login_user: any;
  userbranch_list: any;
  currency_list: any;
  cost_heads_list: any = [];
  branchshowroom_list: any = [];
  source_list: any = [];
  source_display: string = '';
  response_display: string = '';
  type_list: any = ['Standard', 'Project'];
  currency_type_list: any = ['Local', 'Foreign'];
  srVisitOptions: any = ['Yes', 'No', 'Scheduled', 'Not Required'];
  executiveStatusOptions: any = [
    'Interested',
    'Not Interested',
    'Follow Up Required',
    'Quoted',
    'Order Confirmed',
    'Order Lost',
    'Cancelled',
  ];
  teleCallerStatusOptions: any = [
    'Called',
    'Not Reachable',
    'Call Back Requested',
    'Interested',
    'Not Interested',
    'Wrong Number',
  ];

  @Input('tabId') tabId!: number;
  company_list: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    this.loading = true;

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.setSourceDisplay();
        this.setResponseDisplay();
        console.log('Received model data in parent:', this.model);
      }
    });

    this.getDropdownData();
    this.getBranchShowroomList();

    if (this.document_id != '') {
      this.title = 'View Sales Enquiry';
      this.btnName = 'View Download PDF';
      this.getItemData(this.document_id);
    }
  }

  getDefaultAddressValue(field: string): string {
    if (
      !this.model.customer?.addresses ||
      this.model.customer.addresses.length === 0
    ) {
      return '';
    }

    // Get the first address (default address or first in array)
    const defaultAddress =
      this.model.customer.addresses.find(
        (addr: any) => addr.is_default === 1 || addr.is_default === true,
      ) || this.model.customer.addresses[0];

    if (!defaultAddress) {
      return '';
    }

    switch (field) {
      case 'state':
        return defaultAddress.state?.name || defaultAddress.state_name || '';
      case 'city':
        return defaultAddress.city?.name || defaultAddress.city_name || '';
      default:
        return '';
    }
  }

  getItemData(item_id: any) {
    this.apiService.get('salesenquiry/' + item_id).subscribe((data) => {
      this.model = data.data;
      if (
        this.model.customer &&
        this.model.customer.addresses_json &&
        typeof this.model.customer.addresses_json === 'string'
      ) {
        try {
          this.model.customer.addresses = JSON.parse(
            this.model.customer.addresses_json,
          );
        } catch (e) {
          console.error('Error parsing addresses:', e);
          this.model.customer.addresses = [];
        }
      }

      this.setSourceDisplay();
      this.setResponseDisplay();
      this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
      this.model.discount_percent = this.formatNumber(
        this.model.discount_percent || 0,
      );
      this.model.discount = this.formatNumber(this.model.discount || 0);
      this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);
      this.model.tax = this.formatNumber(this.model.tax || 0);
      this.model.freight = this.formatNumber(this.model.freight || 0);
      this.model.round_off = this.formatNumber(this.model.round_off || 0);
      this.model.total = this.formatNumber(this.model.total || 0);
      this.model.budget = this.formatNumber(this.model.budget || 0);
      this.model.quote_value = this.formatNumber(this.model.quote_value || 0);
      this.model.value = this.formatNumber(this.model.value || 0);
      this.model.order_lost_value = this.formatNumber(
        this.model.order_lost_value || 0,
      );

      if (this.model.tele_caller_id) {
        this.model.tele_caller = {
          id: this.model.tele_caller_id,
          name: this.model.TeleCallerName || '',
        };
      }

      // Set executive object if executive_id exists
      if (this.model.executive_id) {
        this.model.executive = {
          id: this.model.executive_id,
          name: this.model.ExecutiveName || '',
        };
      }

      // Ensure items array exists
      if (!this.model.items || this.model.items.length === 0) {
        this.model.items = [];
      }

      this.initializeContextMenus();
    });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe((data) => {
      var dataList = data.data;

      this.sales_emp_list = dataList?.sales_emp_list;
      this.payment_terms_list = dataList?.payment_terms_list;
      this.uom_group_list = dataList?.uom_group_list;
      this.location_list = dataList?.location_list;
      this.cost_center_list = dataList?.cost_center_list;
      this.item_list = dataList?.item_list;
      this.tax_group_list = dataList?.tax_group_list;
      this.warehouse_list = dataList?.warehouse_list;
      this.currency_list = dataList?.currency_list;
      this.userbranch_list = dataList?.userbranch_list;
      this.company_list = dataList?.company_list;
      this.cost_heads_list = dataList?.cost_heads_list || [];
      this.cost_heads_list = dataList?.cost_heads_list || [];
      this.branchshowroom_list = dataList?.branchshowroom_list || [];

      // add this

      this.source_list = dataList?.source_list || [];
      this.setSourceDisplay();
      this.loading = false;
    });
  }

  getBranchShowroomName(branch_id: any): string {
    if (!branch_id) return '-';
    if (!this.branchshowroom_list || this.branchshowroom_list.length === 0) {
      return '-';
    }
    // Convert both to numbers for proper comparison
    const branch = this.branchshowroom_list.find(
      (item: any) => Number(item.id) === Number(branch_id),
    );
    return branch ? branch.name : '-';
  }

  getBranchShowroomList() {
    // this.apiService.get('common/getBranchShowroomList').subscribe((data) => {
    //   this.branchshowroom_list = data.data || [];
    // });
  }

  getSourceList() {
    this.apiService.get('common/getSourceList').subscribe((data) => {
      this.source_list = data.data || [];
    });
  }
  // getSourceDisplay(sourceValue: any): string {
  //   if (!sourceValue) return '';
  //   if (!this.source_list || this.source_list.length === 0) {
  //     return sourceValue;
  //   }
  //   const selectedCode = String(sourceValue).trim();
  //   const source = this.source_list.find(
  //     (item: any) =>
  //       String(item?.code || item?.id || '').trim() === selectedCode,
  //   );
  //   if (!source) return sourceValue;
  //   return source.name ? `${source.name} (${selectedCode})` : selectedCode;
  // }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1(
      'sales_enquiry',
      this.model,
    );
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions1(
        'sales_enquiry',
        this.model,
      );
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  back() {
    this.tabService.back('sales/enquiry', this.tabId);
    this.closeModel();
  }

  closeModel() {
    this.activeModal.close();
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined && value !== '') {
      return parseFloat(value).toFixed(2);
    }
    return '0.00';
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntry(
          this,
          'salesenquiry',
          this.model.id,
          (updatedList) => {
            this.masterService.setSenquiryDataList(updatedList);
          },
        );
        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'salesenquiry',
          this.model.id,
          (updatedList) => {
            this.masterService.setSenquiryDataList(updatedList);
          },
        );
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap(
          'sales_enquiry',
          this.model.id,
          'sales',
        );
        break;
    }
  }

  getPaymenttermName(item_id: any): string {
    if (item_id != '') {
      const uom = this.payment_terms_list?.find((item) => item.id == item_id);
      return uom ? uom.name : '';
    }
    return '';
  }

  getWarehouseName(item_id: any): string {
    if (item_id != '') {
      const uom = this.warehouse_list?.find((item) => item.id == item_id);
      return uom ? uom.name : '';
    }
    return '';
  }

  getCostcenterName(item_id: any): string {
    if (item_id != '') {
      const uom = this.cost_center_list?.find((item) => item.id == item_id);
      return uom ? uom.name : '';
    }
    return '';
  }

  getContactName(item_id: any): string {
    if (this.model.customer?.contactPersons && item_id) {
      const contact = this.model.customer.contactPersons.find(
        (item: any) => item.id == item_id,
      );
      return contact ? contact.name : '';
    }
    return '';
  }

  getCurrencyName(item_id: any): string {
    if (item_id != '') {
      const currency = this.currency_list?.find((item) => item.id == item_id);
      return currency ? currency.name : '';
    }
    return '';
  }

  getCompanyName(item_id: any): string {
    console.log('branchid', item_id);

    if (item_id != '') {
      const branch = this.company_list?.find((item) => item.id == item_id);
      return branch ? branch.name : '';
    }
    return '';
  }

  getCostHeadKey(costHeadId: number): string {
    return `cost_head_${costHeadId}`;
  }

  getCostHeadCode(costHeadId: number): string {
    return `cost_head_${costHeadId}_code`;
  }

  getCostHeadType(costHeadId: number): string {
    return `cost_head_${costHeadId}_type`;
  }

  shouldShowOrderLostValue(): boolean {
    return (
      this.model.executive_status === 'Order Lost' ||
      this.model.executive_status === 'Lost' ||
      this.model.status === 'Order Lost'
    );
  }

  findRecord() {
    this.title = 'View Sales Enquiry';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'salesenquiry',
    );
  }

  addNewRecord() {
    this.title = 'Add Sales Enquiry';
    this.iconButtonService.addNewRecord('salesenquiry');
  }

  previousRecord() {
    this.title = 'View Sales Enquiry';
    this.iconButtonService.previousRecord(this.findNo, 'salesenquiry');
  }

  nextRecord() {
    this.title = 'View Sales Enquiry';
    this.iconButtonService.nextRecord(this.findNo, 'salesenquiry');
  }

  firstRecord() {
    this.title = 'View Sales Enquiry';
    this.iconButtonService.firstRecord('salesenquiry');
  }

  async lastRecord() {
    this.title = 'View Sales Enquiry';
    await this.iconButtonService.lastRecord(this.findNo, 'salesenquiry');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salesenquiry');
  }

  async duplicateRecord() {
    this.title = 'Add Sales Enquiry';
    await this.iconButtonService.duplicateRecord('salesenquiry', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'salesenquiry');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(
      event,
      this.findNo,
      'salesenquiry',
    );
    this.isReadOnly = true;
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
  setSourceDisplay(): void {
    const sourceCode = String(this.model?.source || '').trim();

    if (!sourceCode) {
      this.source_display = '';
      return;
    }

    const source = this.source_list?.find((item: any) => {
      const code = String(
        item?.code ?? item?.source_code ?? item?.sourceCode ?? item?.id ?? '',
      ).trim();
      return code === sourceCode;
    });

    if (!source) {
      this.source_display = '';
      return;
    }

    const sourceName = String(
      source?.name ??
        source?.source ??
        source?.source_name ??
        source?.SourceName ??
        '',
    ).trim();

    this.source_display = sourceName
      ? `${sourceName} (${sourceCode})`
      : sourceCode;
  }

  viewCustomerDetails() {
    if (!this.model.customer_id) {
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

  setResponseDisplay(): void {
    const response = this.model?.response || '';
    if (!response) {
        this.response_display = '-';
        return;
    }
    
    // Capitalize the response for display
    const trimmed = String(response).trim();
    if (trimmed.toLowerCase() === 'yes') {
        this.response_display = 'Yes';
    } else if (trimmed.toLowerCase() === 'no') {
        this.response_display = 'No';
    } else {
        this.response_display = trimmed;
    }
}
}