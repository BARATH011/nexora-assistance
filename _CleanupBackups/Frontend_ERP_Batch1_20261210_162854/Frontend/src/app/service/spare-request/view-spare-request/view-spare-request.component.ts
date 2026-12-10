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
  selector: 'app-view-spare-request',
  templateUrl: './view-spare-request.component.html',
  styleUrls: ['./view-spare-request.component.scss'],
  providers: [DecimalPipe]
})
export class ViewSpareRequestComponent {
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
  title: any = "View Spare Request";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    problem_details: {},
    spare_requirements: [],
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
  types = "spare_request";
  branch_list: any = [];
  
  request_type_list = ['Replacement', 'Repair', 'Upgrade'];
  request_priority_list = ['Normal', 'Urgent', 'Critical'];
  status_list = ['Draft', 'Submitted', 'Approved', 'Issued', 'Rejected'];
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
      this.title = "View Spare Request";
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
    this.apiService.get('spare-request/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.formatNumbers();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching spare request:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.problem_details = this.model.problem_details || {};
    this.model.spare_requirements = this.model.spare_requirements || [];
    this.model.remarks_attachments = this.model.remarks_attachments || {};
  }

  formatNumbers() {
    if (this.model.spare_requirements) {
      this.model.spare_requirements.forEach((item: any) => {
        item.quantity = this.formatNumber(item.quantity);
        item.unit_price = this.formatNumber(item.unit_price);
        item.amount = this.formatNumber(item.amount);
      });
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

  // Get value from problem_details
  getProblemDetail(key: string): string {
    if (!this.model.problem_details) return '-';
    return this.model.problem_details[key] || '-';
  }

  // Get value from remarks_attachments
  getRemarksValue(key: string): string {
    if (!this.model.remarks_attachments) return '-';
    return this.model.remarks_attachments[key] || '-';
  }

  // Calculate total amount
  calculateTotalAmount(): number {
    if (!this.model.spare_requirements) return 0;
    return this.model.spare_requirements.reduce((total: number, item: any) => {
      return total + (parseFloat(item.amount) || 0);
    }, 0);
  }

  // Get equipment type name
  getEquipmentTypeName(typeId: string): string {
    if (!typeId) return '-';
    // You might want to fetch this from a service or have a lookup
    return typeId;
  }

  // Get equipment model name
  getEquipmentModelName(modelId: string): string {
    if (!modelId) return '-';
    // You might want to fetch this from a service or have a lookup
    return modelId;
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('spare_request', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('spare_request', this.model);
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
        this.modalService.cancelEntryWithReason(this, "spare-request", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "spare-request", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("spare_request", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Spare Request";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'spare-request');
  }

  addNewRecord() {
    this.title = "Add Spare Request";
    this.iconButtonService.addNewRecord('spare-request');
  }

  previousRecord() {
    this.title = "View Spare Request";
    this.iconButtonService.previousRecord(this.model.id, 'spare-request');
  }

  nextRecord() {
    this.title = "View Spare Request";
    this.iconButtonService.nextRecord(this.model.id, 'spare-request');
  }

  firstRecord() {
    this.title = "View Spare Request";
    this.iconButtonService.firstRecord('spare-request');
  }

  async lastRecord() {
    this.title = "View Spare Request";
    await this.iconButtonService.lastRecord(this.model.id, 'spare-request');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'spare-request');
  }

  async duplicateRecord() {
    this.title = "Add Spare Request";
    await this.iconButtonService.duplicateRecord('spare-request', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'spare_request');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/spare-request', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'spare-request');
  }
}