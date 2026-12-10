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
  selector: 'app-view-engineer-allocation',
  templateUrl: './view-engineer-allocation.component.html',
  styleUrls: ['./view-engineer-allocation.component.scss'],
  providers: [DecimalPipe]
})
export class ViewEngineerAllocationComponent {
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
  title: any = "View Engineer Allocation";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    engineer_allocation: {},
    schedule_availability: {},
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
  types = "engineer_allocation";
  branch_list: any = [];
  
  call_type_list = ['Breakdown', 'Preventive'];
  priority_list = ['Low', 'Medium', 'High', 'Critical'];
  call_status_list = ['Open', 'Assigned', 'In Progress', 'Completed', 'Cancelled'];
  contract_type_list = ['AMC', 'MMC', 'On-Call'];
  team_list: any = [];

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
      this.title = "View Engineer Allocation";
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
      this.team_list = dataList?.team_list || [];
    });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('engineer-allocation/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.ensureAllStructures();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching engineer allocation:', error);
        this.loadingService.hide();
      }
    });
  }

  // Ensure all nested structures exist
  ensureAllStructures() {
    this.model.engineer_allocation = this.model.engineer_allocation || {};
    this.model.schedule_availability = this.model.schedule_availability || {};
    this.model.remarks_attachments = this.model.remarks_attachments || {};
  }

  // ==================== HELPER METHODS ====================
  getBranchName(branch_id: any): string {
    if (!branch_id) return '-';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : branch_id;
  }

  // Get value from engineer_allocation
  getAllocationValue(key: string): string {
    if (!this.model.engineer_allocation) return '-';
    
    if (key === 'assigned_engineer') {
      return this.model.engineer_allocation.assigned_engineer?.name || '-';
    }
    if (key === 'reassign_engineer') {
      return this.model.engineer_allocation.reassign_engineer?.name || '-';
    }
    
    return this.model.engineer_allocation[key] !== null && 
           this.model.engineer_allocation[key] !== undefined ? 
           this.model.engineer_allocation[key] : '-';
  }

  // Get value from schedule_availability
  getScheduleValue(key: string): string {
    if (!this.model.schedule_availability) return '-';
    return this.model.schedule_availability[key] || '-';
  }

  // Get value from remarks_attachments
  getRemarksValue(key: string): string {
    if (!this.model.remarks_attachments) return '-';
    return this.model.remarks_attachments[key] || '-';
  }

  // Format time for display
  formatTime(time: string): string {
    if (!time) return '-';
    return time.substring(0, 5); // HH:MM format
  }

  // Format date for display
  formatDate(date: string): string {
    if (!date) return '-';
    return date;
  }

  // Get team name from ID
  getTeamName(teamId: string): string {
    if (!teamId) return '-';
    const team = this.team_list.find((t: any) => t.id === teamId || t.name === teamId);
    return team ? team.name : teamId;
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('engineer_allocation', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('engineer_allocation', this.model);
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
        this.modalService.cancelEntryWithReason(this, "engineer-allocation", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "engineer-allocation", this.model.id, () => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("engineer_allocation", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Engineer Allocation";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'engineer-allocation');
  }

  addNewRecord() {
    this.title = "Add Engineer Allocation";
    this.iconButtonService.addNewRecord('engineer-allocation');
  }

  previousRecord() {
    this.title = "View Engineer Allocation";
    this.iconButtonService.previousRecord(this.model.id, 'engineer-allocation');
  }

  nextRecord() {
    this.title = "View Engineer Allocation";
    this.iconButtonService.nextRecord(this.model.id, 'engineer-allocation');
  }

  firstRecord() {
    this.title = "View Engineer Allocation";
    this.iconButtonService.firstRecord('engineer-allocation');
  }

  async lastRecord() {
    this.title = "View Engineer Allocation";
    await this.iconButtonService.lastRecord(this.model.id, 'engineer-allocation');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'engineer-allocation');
  }

  async duplicateRecord() {
    this.title = "Add Engineer Allocation";
    await this.iconButtonService.duplicateRecord('engineer-allocation', this.model);
  }

  excelRecord() {
    // Implement if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'engineer_allocation');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/engineer-allocation', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'engineer-allocation');
  }
}