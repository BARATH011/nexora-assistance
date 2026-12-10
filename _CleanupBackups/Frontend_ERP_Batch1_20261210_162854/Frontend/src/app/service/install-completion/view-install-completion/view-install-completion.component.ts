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
  selector: 'app-view-install-completion',
  templateUrl: './view-install-completion.component.html',
  styleUrls: ['./view-install-completion.component.scss'],
  providers: [DecimalPipe]
})
export class ViewInstallCompletionComponent {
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
  title: any = "View Installation Completion";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    items: [],
    installation_details: {},
    installation_checklist: {},
    safety_quality_checklist: {},
    user_training_handover: {},
    pending_issues: {}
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
  types = "installation_completion";
  branch_list: any = [];
  uom_group_list: any = [];
  pre_installation_status_list = [
    { id: 'Pending', name: 'Pending' },
    { id: 'In Progress', name: 'In Progress' },
    { id: 'Completed', name: 'Completed' },
    { id: 'On Hold', name: 'On Hold' }
  ];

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
      this.title = "View Installation Completion";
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
      this.uom_group_list = dataList?.uom_group_list || [];
    });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('installation-completion/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.formatModelNumbers();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching installation completion:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all checklist structures exist
  ensureAllStructures() {
    this.model.installation_details = this.model.installation_details || {};
    this.model.installation_checklist = this.model.installation_checklist || {};
    this.model.safety_quality_checklist = this.model.safety_quality_checklist || {};
    this.model.user_training_handover = this.model.user_training_handover || {};
    this.model.pending_issues = this.model.pending_issues || {};
    this.model.items = this.model.items || [];
  }

  formatModelNumbers() {
    // Format any numeric fields if needed
    if (this.model.items) {
      this.model.items.forEach((item: any) => {
        item.so_qty = this.formatNumber(item.so_qty);
        item.invoice_qty = this.formatNumber(item.invoice_qty);
        item.installed_qty = this.formatNumber(item.installed_qty);
      });
    }
    if (this.model.user_training_handover) {
      this.model.user_training_handover.training_duration = 
        this.formatNumber(this.model.user_training_handover.training_duration);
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
    const uom = this.uom_group_list.find((u: any) => u.id == uom_code);
    return uom ? uom.name : uom_code;
  }

  getPreInstallationStatusLabel(status: string): string {
    if (!status) return '-';
    const item = this.pre_installation_status_list.find(p => p.id === status);
    return item ? item.name : status;
  }

  // Format boolean values for display
  formatChecklistValue(value: any): string {
    if (value === 1 || value === '1' || value === true) return 'Yes';
    if (value === 0 || value === '0' || value === false) return 'No';
    if (value === null || value === undefined || value === '') return 'N/A';
    return String(value);
  }

  // Get value from installation checklist
  getInstallationChecklistValue(key: string): string {
    if (!this.model.installation_checklist) return 'N/A';
    return this.formatChecklistValue(this.model.installation_checklist[key]);
  }

  // Get value from safety & quality checklist
  getSafetyQualityValue(key: string): string {
    if (!this.model.safety_quality_checklist) return 'N/A';
    return this.formatChecklistValue(this.model.safety_quality_checklist[key]);
  }

  // Get value from user training & handover
  getUserTrainingValue(key: string): string {
    if (!this.model.user_training_handover) return 'N/A';
    return this.formatChecklistValue(this.model.user_training_handover[key]);
  }

  // Get value from pending issues
  getPendingIssuesValue(key: string): string {
    if (!this.model.pending_issues) return 'N/A';
    return this.formatChecklistValue(this.model.pending_issues[key]);
  }

  // Get value from installation details
  getInstallationDetailsValue(key: string): string {
    if (!this.model.installation_details) return 'N/A';
    return this.formatChecklistValue(this.model.installation_details[key]);
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('installation_completion', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('installation_completion', this.model);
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

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "installation-completion", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "installation-completion", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("installation_completion", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Installation Completion";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'installation-completion');
  }

  addNewRecord() {
    this.title = "Add Installation Completion";
    this.iconButtonService.addNewRecord('installation-completion');
  }

  previousRecord() {
    this.title = "View Installation Completion";
    this.iconButtonService.previousRecord(this.model.id, 'installation-completion');
  }

  nextRecord() {
    this.title = "View Installation Completion";
    this.iconButtonService.nextRecord(this.model.id, 'installation-completion');
  }

  firstRecord() {
    this.title = "View Installation Completion";
    this.iconButtonService.firstRecord('installation-completion');
  }

  async lastRecord() {
    this.title = "View Installation Completion";
    await this.iconButtonService.lastRecord(this.model.id, 'installation-completion');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'installation-completion');
  }

  async duplicateRecord() {
    this.title = "Add Installation Completion";
    await this.iconButtonService.duplicateRecord('installation-completion', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'installation_completion');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/installation-completion', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'installation-completion');
  }
}