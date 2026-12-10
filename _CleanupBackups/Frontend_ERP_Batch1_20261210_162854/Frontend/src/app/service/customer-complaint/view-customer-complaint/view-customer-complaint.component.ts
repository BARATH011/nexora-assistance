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
  selector: 'app-view-customer-complaint',
  templateUrl: './view-customer-complaint.component.html',
  styleUrls: ['./view-customer-complaint.component.scss'],
  providers: [DecimalPipe]
})
export class ViewCustomerComplaintComponent {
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
  title: any = "View Customer Complaint";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    complaint_details: {},
    resolution_details: {},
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
  types = "customer_complaint";
  branch_list: any = [];
  
  complaint_source_list = ['Phone', 'Email', 'WhatsApp', 'Walk-In'];
  complaint_type_list = ['Service', 'Product', 'Billing', 'Behaviour'];
  complaint_priority_list = ['Low', 'Medium', 'High', 'Critical'];
  complaint_status_list = ['Open', 'In Progress', 'Resolved', 'Closed', 'Escalated'];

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
      this.title = "View Customer Complaint";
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
    this.apiService.get('customer-complaint/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching customer complaint:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.complaint_details = this.model.complaint_details || {};
    this.model.resolution_details = this.model.resolution_details || {};
    this.model.remarks_attachments = this.model.remarks_attachments || {};
  }

  // ==================== HELPER METHODS ====================
  getBranchName(branch_id: any): string {
    if (!branch_id) return '-';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : branch_id;
  }

  // Get value from complaint_details
  getComplaintDetail(key: string): string {
    if (!this.model.complaint_details) return '-';
    return this.model.complaint_details[key] || '-';
  }

  // Get value from resolution_details
  getResolutionDetail(key: string): string {
    if (!this.model.resolution_details) return '-';
    
    if (key === 'assigned_to') {
      return this.model.resolution_details.assigned_to?.name || '-';
    }
    
    return this.model.resolution_details[key] || '-';
  }

  // Get value from remarks_attachments
  getRemarksValue(key: string): string {
    if (!this.model.remarks_attachments) return '-';
    return this.model.remarks_attachments[key] || '-';
  }

  // Get priority badge class
  getPriorityBadgeClass(priority: string): string {
    switch(priority) {
      case 'Critical': return 'badge-danger';
      case 'High': return 'badge-warning';
      case 'Medium': return 'badge-info';
      case 'Low': return 'badge-secondary';
      default: return 'badge-secondary';
    }
  }

  // Get status badge class
  getStatusBadgeClass(status: string): string {
    switch(status) {
      case 'Open': return 'badge-primary';
      case 'In Progress': return 'badge-info';
      case 'Resolved': return 'badge-success';
      case 'Closed': return 'badge-secondary';
      case 'Escalated': return 'badge-danger';
      default: return 'badge-secondary';
    }
  }

  // Calculate days open
  getDaysOpen(): number {
    if (!this.model.complaint_date) return 0;
    
    const complaintDate = new Date(this.model.complaint_date);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - complaintDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('customer_complaint', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('customer_complaint', this.model);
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
        this.modalService.cancelEntryWithReason(this, "customer-complaint", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "customer-complaint", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("customer_complaint", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Customer Complaint";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'customer-complaint');
  }

  addNewRecord() {
    this.title = "Add Customer Complaint";
    this.iconButtonService.addNewRecord('customer-complaint');
  }

  previousRecord() {
    this.title = "View Customer Complaint";
    this.iconButtonService.previousRecord(this.model.id, 'customer-complaint');
  }

  nextRecord() {
    this.title = "View Customer Complaint";
    this.iconButtonService.nextRecord(this.model.id, 'customer-complaint');
  }

  firstRecord() {
    this.title = "View Customer Complaint";
    this.iconButtonService.firstRecord('customer-complaint');
  }

  async lastRecord() {
    this.title = "View Customer Complaint";
    await this.iconButtonService.lastRecord(this.model.id, 'customer-complaint');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'customer-complaint');
  }

  async duplicateRecord() {
    this.title = "Add Customer Complaint";
    await this.iconButtonService.duplicateRecord('customer-complaint', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'customer_complaint');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/customer-complaint', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'customer-complaint');
  }
}