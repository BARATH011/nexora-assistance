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
  selector: 'app-view-service-call',
  templateUrl: './view-service-call.component.html',
  styleUrls: ['./view-service-call.component.scss'],
  providers: [DecimalPipe]
})
export class ViewServiceCallComponent {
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
  title: any = "View Service Call";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    equipment_info: [],
    attachments: {}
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
  types = "service_call";
  branch_list: any = [];
  uom_list: any = [];
  
  callTypes = ['Breakdown', 'Preventive'];
  priorities = ['Low', 'Medium', 'High', 'Urgent'];
  callStatuses = ['Open', 'Assigned', 'In-progress', 'On Hold', 'Closed'];
  contractTypes = ['Standard', 'Premium', 'Custom'];
  contractStatuses = ['Active', 'Inactive', 'Expired', 'Pending'];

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
      this.title = "View Service Call";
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
      this.uom_list = dataList?.uom_list || [];
    });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('service-call/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.formatNumbers();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching service call:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.equipment_info = this.model.equipment_info || [];
    this.model.attachments = this.model.attachments || { attachments_list: [] };
  }

  formatNumbers() {
    if (this.model.equipment_info) {
      this.model.equipment_info.forEach((item: any) => {
        item.so_qty = this.formatNumber(item.so_qty);
        item.invoice_qty = this.formatNumber(item.invoice_qty);
      });
    }
  }

  // ==================== HELPER METHODS ====================
  getBranchName(branch_id: any): string {
    if (!branch_id) return '-';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : branch_id;
  }

  getUOMName(uom_code: any): string {
    if (!uom_code) return '-';
    const uom = this.uom_list.find((u: any) => u.id == uom_code || u.code == uom_code);
    return uom ? uom.name : uom_code;
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '0.000';
  }

  // Get value from equipment info
  getEquipmentValue(item: any, key: string): string {
    if (!item) return '-';
    return item[key] !== null && item[key] !== undefined ? item[key] : '-';
  }

  // Format team size
  getTeamSize(): string {
    if (!this.model.team_size && this.model.team_size !== 0) return '-';
    return this.model.team_size.toString();
  }

  // The CSR Days tab tracks one engineer per visit; the printed/viewed document
  // should reflect whoever was assigned on the most recent (last) visit row,
  // falling back to the header-level assigned engineer if no visits exist.
  get lastAssignedEngineerName(): string {
    const csrDays: any[] = this.model.csr_days || [];
    for (let i = csrDays.length - 1; i >= 0; i--) {
      if (csrDays[i]?.engineer_name) return csrDays[i].engineer_name;
    }
    return this.model.assigned_engineer_name || '';
  }

  // Format support team
  getSupportTeam(): string {
    if (!this.model.support_team) return '-';
    
    if (Array.isArray(this.model.support_team)) {
      return this.model.support_team.join(', ');
    }
    
    if (typeof this.model.support_team === 'string') {
      return this.model.support_team;
    }
    
    return '-';
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_call', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_call', this.model);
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
        // Cancelling a Service Call reverses its spare-stock deductions and
        // journal entry (same journal_id, debit/credit swapped) server-side,
        // so a cancellation reason is required.
        this.modalService.cancelEntryWithReason(this, "service-call", this.model.id, () => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-call", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_call", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Service Call";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-call');
  }

  addNewRecord() {
    this.title = "Add Service Call";
    this.iconButtonService.addNewRecord('service-call');
  }

  previousRecord() {
    this.title = "View Service Call";
    this.iconButtonService.previousRecord(this.model.id, 'service-call');
  }

  nextRecord() {
    this.title = "View Service Call";
    this.iconButtonService.nextRecord(this.model.id, 'service-call');
  }

  firstRecord() {
    this.title = "View Service Call";
    this.iconButtonService.firstRecord('service-call');
  }

  async lastRecord() {
    this.title = "View Service Call";
    await this.iconButtonService.lastRecord(this.model.id, 'service-call');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-call');
  }

  async duplicateRecord() {
    this.title = "Add Service Call";
    await this.iconButtonService.duplicateRecord('service-call', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_call');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/service-call', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-call');
  }
}