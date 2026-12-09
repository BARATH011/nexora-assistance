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
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-view-service-contract',
  templateUrl: './view-service-contract.component.html',
  styleUrls: ['./view-service-contract.component.scss'],
  providers: [DecimalPipe]
})
export class ViewServiceContractComponent {
  // ==================== VIEW CHILDREN ====================
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;

  // ==================== INPUT PROPERTIES ====================
  @Input() document_id: any = '';
  @Input('tabId') tabId!: number;

  // ==================== BUTTON CONFIGURATION ====================
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  iconButtonConfig = [
    { name: 'Print', onclickevent: () => this.printRecord() },
    { name: 'Excel', onclickevent: () => this.excelRecord() },
    { name: 'PDF', onclickevent: () => this.viewReport() },
    { name: 'Find', onclickevent: () => this.findRecord() },
    { name: 'Add New', onclickevent: () => this.addNewRecord() },
    { name: 'First Record', onclickevent: () => this.firstRecord() },
    { name: 'Previous Record', onclickevent: () => this.previousRecord() },
    { name: 'Next Record', onclickevent: () => this.nextRecord() },
    { name: 'Last Record', onclickevent: () => this.lastRecord() },
    { name: 'Duplicate', onclickevent: () => this.duplicateRecord() },
    { name: 'Back', onclickevent: () => this.back() }
  ];

  // ==================== COMPONENT STATE ====================
  title: any = "View Service Contract";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    customer_details: {},
    service_coverage: {},
    spare_billing: {},
    commercial_payment: {},
    sla_penalty: {},
    internal_controls: {},
    remarks_attachments: {}
  };
  
  loading = false;
  isReadOnly: boolean = true;
  print_flg: boolean;
  searchIconActive: boolean;
  btnName: any = "View Download PDF";
  current_date = new Date();
  
  private subscription: Subscription;

  // ==================== DATA LISTS ====================
  fileUrl = DattaConfig.fileUrl;
  types = "service_contract";
  branch_list: any = [];
  
  contract_type_list = ['AMC', 'MMC', 'On-Call'];
  billing_frequency_list = ['Monthly', 'Quarterly', 'Half-Yearly', 'One-Time'];
  yes_no_list = ['Yes', 'No'];

  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  // ==================== CONSTRUCTOR ====================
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
    private loadingService: LoadingService
  ) {}

  // ==================== LIFECYCLE HOOKS ====================
  ngOnInit() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        console.log('Received model data in parent:', this.model);
      }
    });

    this.getDropdownData();

    if (this.document_id) {
      this.title = "View Service Contract";
      this.btnName = "View Download PDF";
      this.getItemData(this.document_id);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  // ==================== DATA FETCHING METHODS ====================
  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(data => {
      var dataList = data.data;
      this.branch_list = dataList?.userbranch_list || [];
    });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('service-contract/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.formatNumbers();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching service contract:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.customer_details = this.model.customer_details || {};
    this.model.service_coverage = this.model.service_coverage || {};
    this.model.spare_billing = this.model.spare_billing || {};
    this.model.commercial_payment = this.model.commercial_payment || {};
    this.model.sla_penalty = this.model.sla_penalty || {};
    this.model.internal_controls = this.model.internal_controls || {};
    this.model.remarks_attachments = this.model.remarks_attachments || {};
  }

  formatNumbers() {
    if (this.model.service_coverage) {
      this.model.service_coverage.no_of_preventive_visits = 
        this.formatNumber(this.model.service_coverage.no_of_preventive_visits);
      this.model.service_coverage.breakdown_visits_allowed = 
        this.formatNumber(this.model.service_coverage.breakdown_visits_allowed);
    }
    
    if (this.model.spare_billing) {
      this.model.spare_billing.spares_discount_percentage = 
        this.formatNumber(this.model.spare_billing.spares_discount_percentage);
    }
    
    if (this.model.commercial_payment) {
      this.model.commercial_payment.contract_value = 
        this.formatNumber(this.model.commercial_payment.contract_value);
      this.model.commercial_payment.gst_percentage = 
        this.formatNumber(this.model.commercial_payment.gst_percentage);
      this.model.commercial_payment.total_contract_amount = 
        this.formatNumber(this.model.commercial_payment.total_contract_amount);
    }
  }

  // ==================== HELPER METHODS ====================
  getBranchName(branch_id: any): string {
    if (!branch_id) return '-';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : branch_id;
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
    }
    return '0.00';
  }

  // Get value from customer_details
  getCustomerDetail(key: string): string {
    if (!this.model.customer_details) return '-';
    return this.model.customer_details[key] || '-';
  }

  // Get value from service_coverage
  getServiceCoverage(key: string): string {
    if (!this.model.service_coverage) return '-';
    return this.model.service_coverage[key] !== null && 
           this.model.service_coverage[key] !== undefined ? 
           this.model.service_coverage[key] : '-';
  }

  // Get value from spare_billing
  getSpareBilling(key: string): string {
    if (!this.model.spare_billing) return '-';
    return this.model.spare_billing[key] || '-';
  }

  // Get value from commercial_payment
  getCommercialPayment(key: string): string {
    if (!this.model.commercial_payment) return '-';
    return this.model.commercial_payment[key] !== null && 
           this.model.commercial_payment[key] !== undefined ? 
           this.model.commercial_payment[key] : '-';
  }

  // Get value from sla_penalty
  getSlaPenalty(key: string): string {
    if (!this.model.sla_penalty) return '-';
    return this.model.sla_penalty[key] || '-';
  }

  // Get value from internal_controls
  getInternalControl(key: string): string {
    if (!this.model.internal_controls) return '-';
    
    if (key === 'assigned_service_manager') {
      return this.model.internal_controls.assigned_service_manager?.name || '-';
    }
    if (key === 'assigned_service_technician') {
      return this.model.internal_controls.assigned_service_technician?.name || '-';
    }
    
    return this.model.internal_controls[key] || '-';
  }

  // Get value from remarks_attachments
  getRemarksAttachment(key: string): string {
    if (!this.model.remarks_attachments) return '-';
    return this.model.remarks_attachments[key] || '-';
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_contract', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_contract', this.model);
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

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "service-contract", this.model.id, () => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-contract", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_contract", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Service Contract";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-contract');
  }

  addNewRecord() {
    this.title = "Add Service Contract";
    this.iconButtonService.addNewRecord('service-contract');
  }

  previousRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.previousRecord(this.model.id, 'service-contract');
  }

  nextRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.nextRecord(this.model.id, 'service-contract');
  }

  firstRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.firstRecord('service-contract');
  }

  async lastRecord() {
    this.title = "View Service Contract";
    await this.iconButtonService.lastRecord(this.model.id, 'service-contract');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-contract');
  }

  async duplicateRecord() {
    this.title = "Add Service Contract";
    await this.iconButtonService.duplicateRecord('service-contract', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_contract');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/service-contract', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-contract');
  }
}