import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe, DatePipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { UsersService } from 'src/app/_services/users.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-view-corrective-action',
  templateUrl: './view-corrective-action.component.html',
  styleUrls: ['./view-corrective-action.component.scss'],
  providers: [DecimalPipe, DatePipe]
})
export class ViewCorrectiveActionComponent {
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
  title: any = "View Corrective Action";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    assignment_details: {},
    resolution_details: {},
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
  types = "corrective_action";
  branch_list: any = [];
  
  department_list = ['Service', 'Technical', 'Quality', 'Customer Support', 'Management'];
  resolution_status_list = ['Resolved', 'Partially Resolved', 'Rejected'];
  customer_acceptance_list = ['Accepted', 'Rejected'];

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
    private datePipe: DatePipe,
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
      this.title = "View Corrective Action";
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
    this.apiService.get('corrective-action/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching corrective action:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.assignment_details = this.model.assignment_details || {};
    this.model.resolution_details = this.model.resolution_details || {};
    this.model.attachments = this.model.attachments || {};
  }

  // ==================== HELPER METHODS ====================
  getBranchName(branch_id: any): string {
    if (!branch_id) return '-';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : branch_id;
  }

  // Get value from assignment_details
  getAssignmentDetail(key: string): string {
    if (!this.model.assignment_details) return '-';
    
    if (key === 'assigned_to') {
      return this.model.assignment_details.assigned_to?.name || '-';
    }
    
    if (key === 'followup_date') {
      return this.model.assignment_details.followup_date ? 
        this.datePipe.transform(this.model.assignment_details.followup_date, 'short') || '-' : '-';
    }
    
    return this.model.assignment_details[key] || '-';
  }

  // Get value from resolution_details
  getResolutionDetail(key: string): string {
    if (!this.model.resolution_details) return '-';
    
    if (key === 'resolution_date') {
      return this.model.resolution_details.resolution_date ? 
        this.datePipe.transform(this.model.resolution_details.resolution_date, 'short') || '-' : '-';
    }
    
    return this.model.resolution_details[key] || '-';
  }

  // Get value from attachments
  getAttachmentValue(key: string): string {
    if (!this.model.attachments) return '-';
    return this.model.attachments[key] || '-';
  }

  // Get status badge class
  getStatusBadgeClass(status: string): string {
    switch(status) {
      case 'Open': return 'badge-primary';
      case 'In Progress': return 'badge-info';
      case 'Resolved': return 'badge-success';
      case 'Closed': return 'badge-secondary';
      case 'Rejected': return 'badge-danger';
      default: return 'badge-secondary';
    }
  }

  // Get resolution status badge class
  getResolutionStatusBadgeClass(status: string): string {
    switch(status) {
      case 'Resolved': return 'badge-success';
      case 'Partially Resolved': return 'badge-warning';
      case 'Rejected': return 'badge-danger';
      default: return 'badge-secondary';
    }
  }

  // Get customer acceptance badge class
  getAcceptanceBadgeClass(acceptance: string): string {
    switch(acceptance) {
      case 'Accepted': return 'badge-success';
      case 'Rejected': return 'badge-danger';
      default: return 'badge-secondary';
    }
  }

  // Calculate days since complaint
  getDaysSinceComplaint(): number {
    if (!this.model.complaint_date) return 0;
    
    const complaintDate = new Date(this.model.complaint_date);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - complaintDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  // Calculate days to resolve
  getDaysToResolve(): number {
    if (!this.model.complaint_date || !this.model.resolution_details?.resolution_date) return 0;
    
    const complaintDate = new Date(this.model.complaint_date);
    const resolutionDate = new Date(this.model.resolution_details.resolution_date);
    const diffTime = Math.abs(resolutionDate.getTime() - complaintDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('corrective_action', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('corrective_action', this.model);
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
        this.modalService.cancelEntryWithReason(this, "corrective-action", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "corrective-action", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("corrective_action", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Corrective Action";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'corrective-action');
  }

  addNewRecord() {
    this.title = "Add Corrective Action";
    this.iconButtonService.addNewRecord('corrective-action');
  }

  previousRecord() {
    this.title = "View Corrective Action";
    this.iconButtonService.previousRecord(this.model.id, 'corrective-action');
  }

  nextRecord() {
    this.title = "View Corrective Action";
    this.iconButtonService.nextRecord(this.model.id, 'corrective-action');
  }

  firstRecord() {
    this.title = "View Corrective Action";
    this.iconButtonService.firstRecord('corrective-action');
  }

  async lastRecord() {
    this.title = "View Corrective Action";
    await this.iconButtonService.lastRecord(this.model.id, 'corrective-action');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'corrective-action');
  }

  async duplicateRecord() {
    this.title = "Add Corrective Action";
    await this.iconButtonService.duplicateRecord('corrective-action', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'corrective_action');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/corrective-action', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'corrective-action');
  }
}