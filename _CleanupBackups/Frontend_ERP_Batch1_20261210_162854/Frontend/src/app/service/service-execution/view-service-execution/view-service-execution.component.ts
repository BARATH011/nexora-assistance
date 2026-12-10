import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { UsersService } from 'src/app/_services/users.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-view-service-execution',
  templateUrl: './view-service-execution.component.html',
  styleUrls: ['./view-service-execution.component.scss'],
  providers: [DecimalPipe]
})
export class ViewServiceExecutionComponent {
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
  title: any = "View Service Execution";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    equipment_details: {},
    engineer_visits: {
      visit1: {},
      visit2: {}
    },
    spare_used: [],
    additional_charges: {},
    customer_confirmation: {}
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
  types = "service_execution";
  branch_list: any = [];
  
  call_type_list = ['Breakdown', 'Preventive'];
  priority_list = ['Low', 'Medium', 'High', 'Critical'];
  job_status_list = ['Open', 'In Progress', 'Completed', 'Cancelled', 'On Hold'];
  contract_type_list = ['AMC', 'MMC', 'On-Call'];
  contract_status_list = ['Active', 'Expired', 'Cancelled'];
  warranty_status_list = ['Under Warranty', 'Out of Warranty', 'Extended Warranty'];
  equipment_status_list = ['Working', 'Temporary Fix', 'Not Working'];
  yes_no_list = ['Yes', 'No'];
  customer_confirmation_list = ['Accepted', 'Not Accepted'];
  feedback_list = ['Excellent', 'Good', 'Average', 'Poor'];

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
      this.title = "View Service Execution";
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
    this.apiService.get('service-execution/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.formatNumbers();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching service execution:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.equipment_details = this.model.equipment_details || {};
    this.model.engineer_visits = this.model.engineer_visits || { visit1: {}, visit2: {} };
    this.model.engineer_visits.visit1 = this.model.engineer_visits.visit1 || {};
    this.model.engineer_visits.visit2 = this.model.engineer_visits.visit2 || {};
    this.model.spare_used = this.model.spare_used || [];
    this.model.additional_charges = this.model.additional_charges || {};
    this.model.customer_confirmation = this.model.customer_confirmation || {};
  }

  formatNumbers() {
    if (this.model.spare_used) {
      this.model.spare_used.forEach((item: any) => {
        item.qty = this.formatNumber(item.qty);
        item.unit_price = this.formatNumber(item.unit_price);
        item.amount = this.formatNumber(item.amount);
      });
    }
    
    if (this.model.additional_charges) {
      this.model.additional_charges.labour_charges = this.formatNumber(this.model.additional_charges.labour_charges);
      this.model.additional_charges.travel_expenses = this.formatNumber(this.model.additional_charges.travel_expenses);
      this.model.additional_charges.other_charges = this.formatNumber(this.model.additional_charges.other_charges);
      this.model.additional_charges.total_service_cost = this.formatNumber(this.model.additional_charges.total_service_cost);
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

  // Get value from equipment_details
  getEquipmentDetail(key: string): string {
    if (!this.model.equipment_details) return '-';
    return this.model.equipment_details[key] || '-';
  }

  // Get value from engineer visit
  getVisitValue(visitNum: string, key: string): string {
    if (!this.model.engineer_visits || !this.model.engineer_visits[visitNum]) return '-';
    return this.model.engineer_visits[visitNum][key] || '-';
  }

  // Get engineer name for visit
  getEngineerName(visitNum: string): string {
    if (!this.model.engineer_visits || !this.model.engineer_visits[visitNum]) return '-';
    const visit = this.model.engineer_visits[visitNum];
    return visit.engineer?.name || '-';
  }

  // Get spare used total
  getSpareTotal(): number {
    if (!this.model.spare_used) return 0;
    return this.model.spare_used.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.amount) || 0);
    }, 0);
  }

  // Get value from additional_charges
  getAdditionalCharge(key: string): string {
    if (!this.model.additional_charges) return '0.00';
    return this.formatNumber(this.model.additional_charges[key]);
  }

  // Get value from customer_confirmation
  getCustomerConfirmation(key: string): string {
    if (!this.model.customer_confirmation) return '-';
    return this.model.customer_confirmation[key] || '-';
  }

  // Format time values
  formatTime(time: string): string {
    if (!time) return '-';
    return time.substring(0, 5); // HH:MM format
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_execution', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_execution', this.model);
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
        this.modalService.cancelEntryWithReason(this, "service-execution", this.model.id, () => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-execution", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_execution", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Service Execution";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-execution');
  }

  addNewRecord() {
    this.title = "Add Service Execution";
    this.iconButtonService.addNewRecord('service-execution');
  }

  previousRecord() {
    this.title = "View Service Execution";
    this.iconButtonService.previousRecord(this.model.id, 'service-execution');
  }

  nextRecord() {
    this.title = "View Service Execution";
    this.iconButtonService.nextRecord(this.model.id, 'service-execution');
  }

  firstRecord() {
    this.title = "View Service Execution";
    this.iconButtonService.firstRecord('service-execution');
  }

  async lastRecord() {
    this.title = "View Service Execution";
    await this.iconButtonService.lastRecord(this.model.id, 'service-execution');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-execution');
  }

  async duplicateRecord() {
    this.title = "Add Service Execution";
    await this.iconButtonService.duplicateRecord('service-execution', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_execution');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/service-execution', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-execution');
  }
}