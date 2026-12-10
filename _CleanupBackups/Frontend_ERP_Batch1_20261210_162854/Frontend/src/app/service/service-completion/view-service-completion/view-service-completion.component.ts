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
  selector: 'app-view-service-completion',
  templateUrl: './view-service-completion.component.html',
  styleUrls: ['./view-service-completion.component.scss'],
  providers: [DecimalPipe]
})
export class ViewServiceCompletionComponent {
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
  title: any = "View Service Completion";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    work_details: {},
    completion_items: [],
    customer_feedback: {},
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
  types = "service_completion";
  feedbackTypes = "service_completion_feedback";
  branch_list: any = [];
  
  service_type_list = ['Breakdown', 'Preventive', 'AMC', 'MMC'];
  customer_confirmation_list = ['Accepted', 'Not Accepted'];
  customer_feedback_list = ['Excellent', 'Good', 'Average', 'Poor'];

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
      this.title = "View Service Completion";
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
    this.apiService.get('service-completion/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.formatNumbers();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching service completion:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.work_details = this.model.work_details || {};
    this.model.completion_items = this.model.completion_items || [];
    this.model.customer_feedback = this.model.customer_feedback || {};
    this.model.remarks_attachments = this.model.remarks_attachments || {};
  }

  formatNumbers() {
    if (this.model.completion_items) {
      this.model.completion_items.forEach((item: any) => {
        item.quantity = this.formatNumber(item.quantity);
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

  // Get value from work_details
  getWorkDetail(key: string): string {
    if (!this.model.work_details) return '-';
    return this.model.work_details[key] || '-';
  }

  // Get value from customer_feedback
  getFeedbackValue(key: string): string {
    if (!this.model.customer_feedback) return '-';
    return this.model.customer_feedback[key] || '-';
  }

  // Get value from remarks_attachments
  getRemarksValue(key: string): string {
    if (!this.model.remarks_attachments) return '-';
    return this.model.remarks_attachments[key] || '-';
  }

  // Get total items count
  getTotalItems(): number {
    if (!this.model.completion_items) return 0;
    return this.model.completion_items.length;
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_completion', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_completion', this.model);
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
        this.modalService.cancelEntryWithReason(this, "service-completion", this.model.id, () => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-completion", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_completion", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Service Completion";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-completion');
  }

  addNewRecord() {
    this.title = "Add Service Completion";
    this.iconButtonService.addNewRecord('service-completion');
  }

  previousRecord() {
    this.title = "View Service Completion";
    this.iconButtonService.previousRecord(this.model.id, 'service-completion');
  }

  nextRecord() {
    this.title = "View Service Completion";
    this.iconButtonService.nextRecord(this.model.id, 'service-completion');
  }

  firstRecord() {
    this.title = "View Service Completion";
    this.iconButtonService.firstRecord('service-completion');
  }

  async lastRecord() {
    this.title = "View Service Completion";
    await this.iconButtonService.lastRecord(this.model.id, 'service-completion');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-completion');
  }

  async duplicateRecord() {
    this.title = "Add Service Completion";
    await this.iconButtonService.duplicateRecord('service-completion', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_completion');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/service-completion', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-completion');
  }
}