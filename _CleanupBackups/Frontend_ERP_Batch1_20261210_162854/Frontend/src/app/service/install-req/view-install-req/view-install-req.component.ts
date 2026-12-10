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
  selector: 'app-view-install-req',
  templateUrl: './view-install-req.component.html',
  styleUrls: ['./view-install-req.component.scss'],
  providers: [DecimalPipe]
})
export class ViewInstallReqComponent {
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

    motor_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];
  other_parts_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];
  consumable_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];

  // ==================== COMPONENT STATE ====================
  title: any = "View Installation Request";
  model: any = {
    status: '',
    owner: { last_name: '', first_name: '' },
    items: []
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
  types = "install_req";
  uom_group_list: any = [];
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
      this.title = "View Installation Request";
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
      this.uom_group_list = dataList?.uom_group_list || [];
      this.branch_list = dataList?.userbranch_list || [];
    });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('install-req/' + item_id).subscribe({
      next: (data) => {
        this.model = data.data;
        this.formatModelNumbers();
        this.initializeContextMenus();
        this.loadingService.hide();
      },
      error: (error) => {
        console.error('Error fetching installation request:', error);
        this.loadingService.hide();
      }
    });
  }

  formatModelNumbers() {
    // Format any numeric fields if needed
    if (this.model.items) {
      this.model.items.forEach((item: any) => {
        item.so_qty = this.formatNumber(item.so_qty);
        item.invoice_qty = this.formatNumber(item.invoice_qty);
      });
    }
  }

  // ==================== HELPER METHODS ====================
  getUOMName(uom_code: any): string {
    if (!uom_code) return '';
    const uom = this.uom_group_list.find((uom: any) => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getBranchName(branch_id: any): string {
    if (!branch_id) return '';
    const branch = this.branch_list.find((b: any) => b.id == branch_id);
    return branch ? branch.name : '';
  }

  getPriorityLabel(priority: string): string {
    const item = this.priority_list.find(p => p.value === priority);
    return item ? item.label : priority;
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }

  // ==================== CONTEXT MENU METHODS ====================
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('install_req', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('install_req', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

    getMotor_Warranty(status: any): string {
    const uom = this.motor_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getOther_Parts_Warranty(status: any): string {
    const uom = this.other_parts_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getconsumable_Warranty(status: any): string {
    const uom = this.consumable_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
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
    console.log('Option selected item:', item);

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "install-req", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "install-req", this.model.id, (updatedList) => {
          // Handle update if needed
        });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("install_req", this.model.id, "service");
        break;
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Installation Request";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'install-req');
  }

  addNewRecord() {
    this.title = "Add Installation Request";
    this.iconButtonService.addNewRecord('install-req');
  }

  previousRecord() {
    this.title = "View Installation Request";
    this.iconButtonService.previousRecord(this.model.id, 'install-req');
  }

  nextRecord() {
    this.title = "View Installation Request";
    this.iconButtonService.nextRecord(this.model.id, 'install-req');
  }

  firstRecord() {
    this.title = "View Installation Request";
    this.iconButtonService.firstRecord('install-req');
  }

  async lastRecord() {
    this.title = "View Installation Request";
    await this.iconButtonService.lastRecord(this.model.id, 'install-req');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'install-req');
  }

  async duplicateRecord() {
    this.title = "Add Installation Request";
    await this.iconButtonService.duplicateRecord('install-req', this.model);
  }

  excelRecord() {
    // Implement if needed
    // this.iconButtonService.excelRecord(this.model, 'install-req');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'install_req');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/install-req', this.tabId);
    this.closeModal();
  }

  closeModal() {
    this.activeModal.close();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'install-req');
  }
}