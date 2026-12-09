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
  selector: 'app-view-pre-install-check',
  templateUrl: './view-pre-install-check.component.html',
  styleUrls: ['./view-pre-install-check.component.scss'],
  providers: [DecimalPipe]
})
export class ViewPreInstallCheckComponent {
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
  title: any = "View Pre-Installation Check";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    site_readiness_checklist: {},
    logistics_accessibility_checklist: {},
    inspection_details: {}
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
  types = "pre_install_check";
  branch_list: any = [];
  priority_list = [
    { value: 'Low', label: 'Low' },
    { value: 'Medium', label: 'Medium' },
    { value: 'High', label: 'High' },
    { value: 'Urgent', label: 'Urgent' }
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
      this.title = "View Pre-Installation Check";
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
    this.apiService.get('pre-install-check/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureChecklistStructures();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching pre-installation check:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all checklist structures exist
  ensureChecklistStructures() {
    if (!this.model.site_readiness_checklist) {
      this.model.site_readiness_checklist = {};
    }
    
    if (!this.model.logistics_accessibility_checklist) {
      this.model.logistics_accessibility_checklist = {};
    }
    
    if (!this.model.inspection_details) {
      this.model.inspection_details = {};
    }
  }

  // ==================== HELPER METHODS ====================
  getBranchName(branch_id: any): string {
    if (!branch_id) return '-';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : branch_id;
  }

  getPriorityLabel(priority: string): string {
    if (!priority) return '-';
    const item = this.priority_list.find(p => p.value === priority);
    return item ? item.label : priority;
  }

  // Format boolean values for display
  formatChecklistValue(value: any): string {
    if (value === 1 || value === '1' || value === 'Yes' || value === true) return 'Yes';
    if (value === 0 || value === '0' || value === 'No' || value === false) return 'No';
    if (value === null || value === undefined || value === '') return 'N/A';
    return String(value);
  }

  // Get value from site readiness checklist
  getSiteReadinessValue(key: string): string {
    if (!this.model.site_readiness_checklist) return 'N/A';
    return this.formatChecklistValue(this.model.site_readiness_checklist[key]);
  }

  // Get value from logistics checklist
  getLogisticsValue(key: string): string {
    if (!this.model.logistics_accessibility_checklist) return 'N/A';
    return this.formatChecklistValue(this.model.logistics_accessibility_checklist[key]);
  }

  // Get value from inspection details
  getInspectionValue(key: string): string {
    if (!this.model.inspection_details) return 'N/A';
    return this.formatChecklistValue(this.model.inspection_details[key]);
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('pre_install_check', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('pre_install_check', this.model);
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
        this.modalService.cancelEntryWithReason(this, "pre-install-check", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "pre-install-check", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("pre_install_check", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Pre-Installation Check";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'pre-install-check');
  }

  addNewRecord() {
    this.title = "Add Pre-Installation Check";
    this.iconButtonService.addNewRecord('pre-install-check');
  }

  previousRecord() {
    this.title = "View Pre-Installation Check";
    this.iconButtonService.previousRecord(this.model.id, 'pre-install-check');
  }

  nextRecord() {
    this.title = "View Pre-Installation Check";
    this.iconButtonService.nextRecord(this.model.id, 'pre-install-check');
  }

  firstRecord() {
    this.title = "View Pre-Installation Check";
    this.iconButtonService.firstRecord('pre-install-check');
  }

  async lastRecord() {
    this.title = "View Pre-Installation Check";
    await this.iconButtonService.lastRecord(this.model.id, 'pre-install-check');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'pre-install-check');
  }

  async duplicateRecord() {
    this.title = "Add Pre-Installation Check";
    await this.iconButtonService.duplicateRecord('pre-install-check', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'pre_install_check');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/pre-install-check', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'pre-install-check');
  }
}