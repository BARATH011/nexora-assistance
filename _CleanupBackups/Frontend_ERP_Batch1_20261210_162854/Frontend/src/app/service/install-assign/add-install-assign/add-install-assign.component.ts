import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  QueryList,
  SimpleChanges,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { Subscription } from 'rxjs';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { DecimalPipe } from '@angular/common';

// Services
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { LoadingService } from 'src/app/_services/loading.service';

// Components
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';

// Pipes
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

// Config
import { DattaConfig } from 'src/app/app-config';
import { FindInstallReqComponent } from '../../install-req/find-install-req/find-install-req.component';

@Component({
  selector: 'app-add-install-assign',
  templateUrl: './add-install-assign.component.html',
  styleUrls: ['./add-install-assign.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe],
})
export class AddInstallAssignComponent {
  // ==================== VIEW CHILDREN ====================
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  // ==================== INPUT PROPERTIES ====================
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  // ==================== COMPONENT CONFIGURATION ====================
  buttonConfig = { name: 'Back', onclickevent: () => this.back() };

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
    { name: 'Back', onclickevent: () => this.back() },
  ];

  // ==================== MODEL & STATE ====================
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [
      {
        id: '',
        item_id: '',
        item_no: '',
        model: '',
        item_code: '',
        description: '',
        uom_code: '',
        so_qty: '',
        invoice_qty: '',
        remarks: '',
      },
    ],
    assigned_engineer_id: '',
    assigned_engineer_name: '',
    support_team: [],
    team_size: 0,
  };

  // ==================== COMPONENT STATE VARIABLES ====================
  inputValue: string = '';
  isReadOnly: boolean = true;
  print_flg: boolean;
  loading = false;
  returnUrl: string | undefined;
  errors: Array<string> = [];
  fileExt: string = 'JPG, GIF, PNG, PDF';
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;
  btnName: any;
  is_disabled: boolean = false;
  itemsToDelete: any[] = [];
  private subscription: Subscription;

  // ==================== LISTS & DROPDOWN DATA ====================
  customer_list: any = [];
  request_list: any = [];
  branch_list: any = [];
  item_list: any = [];
  uom_group_list: any = [];
  contact_person_list: any = [];
  engineer_list: any = [];
  support_team_list: any = [];

  // ==================== USER & CONFIG DATA ====================
  fileUrl = DattaConfig.fileUrl;
  types = 'install_assign';
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  // ==================== FORM ====================
  installAssignForm!: FormGroup;

  // ==================== CONSTRUCTOR & DEPENDENCY INJECTION ====================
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
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private userService: UsersService,
    private fb: FormBuilder,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  // ==================== LIFECYCLE HOOKS ====================
  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    this.initializeForm();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId);
    }
  }

  ngOnDestroy() {
    if (this.subscription) this.subscription.unsubscribe();
  }

  // ==================== INITIALIZATION METHODS ====================
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== 'Open';
        this.initializeContextMenus();
      }
    });
  }

  private initializeForm() {
    this.installAssignForm = this.fb.group({
      assignment_date: [''],
      branch_id: [''],
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1(
      'install_assign',
      this.model,
    );
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions1(
        'install_assign',
        this.model,
      );
  }

  // ==================== MODE SETUP METHODS ====================
  setupAddMode() {
    this.is_disabled = false;
    this.btnName = 'Save';
    this.getNextItem();
    this.editMode = true;

    this.model = {
      status: 'Open',
      branch_id: this.default_branch_id,
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      assignment_date: this.current_date.toISOString().slice(0, 10),
      assigned_engineer_id: '',
      support_team: [],
      team_size: 0,
      items: [
        {
          id: '',
          item_id: '',
          item_no: '',
          model: '',
          item_code: '',
          description: '',
          uom_code: '',
          so_qty: '',
          invoice_qty: '',
          remarks: '',
        },
      ],
    };

    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId: number) {
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(itemId);
  }

  // ==================== DATA FETCHING METHODS ====================
  private getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe((data) => {
      const dataList = data.data;
      this.uom_group_list = dataList?.uom_group_list;
      this.item_list = dataList?.item_list;
      this.branch_list = dataList?.userbranch_list;
      this.engineer_list = dataList?.engineer_list;
      this.support_team_list = dataList?.support_team_list;
    });
  }

  private fetchAdditionalData() {
    this.warehouseService.getSalesempList().subscribe();
  }

  private getItemData(itemId: number) {
    this.apiService.get('install-assign/' + itemId).subscribe((data) => {
      this.model = data.data;
      this.addInput('');
      this.initializeContextMenus();
    });
  }

  private getNextItem() {
    this.apiService
      .post('documentnumbering/getNextItem', {
        code_type: this.model.branch_id,
        menu_id: this.menuId,
      })
      .subscribe((data) => {
        if (data.data != '') {
          this.model.assignment_num = data.data;
        } else {
          this.model.assignment_num = '';
          this.alertService.showAlert(
            'Warning!',
            'Please set the Document number format.',
            'warning',
          );
        }
      });
  }

  // ==================== FORM & ITEM MANAGEMENT METHODS ====================
  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(
      (item) => item.item_no != '',
    );
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        item_id: '',
        item_no: '',
        model: '',
        item_code: '',
        description: '',
        uom_code: '',
        so_qty: '',
        invoice_qty: '',
        remarks: '',
      });
    }
  }

  onInputChange(event: any, index: number, field: string) {
    const inputValue = event?.target?.value || '';
    this.model.items[index][field] = inputValue;
  }

  get activeItems() {
    const active = this.model.items?.filter((i) => !i.is_deleted) || [];
    const hasEmptyRow = active.some(
      (item) => !item.item_id || item.item_id === '',
    );

    if (!hasEmptyRow) {
      active.push({
        id: '',
        item_id: '',
        item_no: '',
        model: '',
        item_code: '',
        description: '',
        uom_code: '',
        so_qty: '',
        invoice_qty: '',
        remarks: '',
        is_deleted: false,
      });
    }

    return active;
  }

  // ==================== CUSTOMER & REQUEST HANDLING METHODS ====================
  private setDefaultContactPerson(): void {
    if (this.model.customer && this.model.customer.contactPersons) {
      const defaultContact = this.model.customer.contactPersons.find(
        (person: any) => person.is_default === 1,
      );
      if (defaultContact) {
        this.model.contact_person_id = defaultContact.id;
        this.model.contact_person_name = defaultContact.name;
        this.model.contact_number = defaultContact.phone;
        this.model.email_id = defaultContact.email;
      }
    }
  }

  loadCustomerDetails(customer: any) {
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;
    this.setDefaultContactPerson();
  }

  loadRequestDetails(installRequest: any) {
    this.model.install_request = installRequest;
    this.model.request_id = installRequest.id;
    this.model.request_no = installRequest.request_no;
    this.model.customer_id = installRequest.customer_id;
    this.model.customer_name = installRequest.customer_name;
    this.model.contact_person_name = installRequest.contact_person_name;
    this.model.contact_number = installRequest.contact_number;
    this.model.email_id = installRequest.email_id;
    this.model.installation_address = installRequest.installation_address;

    if (installRequest.items && installRequest.items.length > 0) {
      this.model.items = installRequest.items.map((item: any) => ({
        id: '',
        item_id: item.item_id,
        item_no: item.item_no,
        model: item.model || '',
        item_code: item.item_code || '',
        description: item.description || '',
        uom_code: item.uom_code || '',
        so_qty: item.so_qty || 0,
        invoice_qty: item.invoice_qty || 0,
        remarks: item.remarks || '',
      }));
    }
  }

  // ==================== MODAL METHODS ====================
  openAddModal(type: string, index: any = ''): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    switch (type) {
      case 'customer':
        this.openCustomerModal(modalRef, modalOptions);
        break;
      case 'items':
        this.openItemsModal(modalRef, modalOptions, index);
        break;
      case 'engineer':
        this.openEngineerModal(modalRef, modalOptions);
        break;
      case 'sales_employee':
        this.openSalesEmployeeModal(modalRef, modalOptions);
        break;
      case 'requested_by':
        this.openRequestedByModal(modalRef, modalOptions);
        break;
        case 'install_request':
  this.openInstallReqModal(modalRef, modalOptions);
  break;
    }
  }

  private openCustomerModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadCustomerDetails(item);
      modalRef.close();
    });
  }

  private openItemsModal(
    modalRef: any,
    modalOptions: NgbModalOptions,
    index: any,
  ) {
    modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedItems: any[]) => {
        this.handleSelectedItems(selectedItems, index);
        modalRef.close();
      },
    );
  }

  private openEngineerModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      console.log("selected engineer", item);
      
      this.model.assigned_engineer_id = item.id;
      this.model.assigned_engineer_name = item.name;
      modalRef.close();
    });
  }

  private openSalesEmployeeModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.model.sales_employee = item;
      this.model.sales_employee_id = item.id;
      this.model.sales_employee_name = item.name;
      modalRef.close();
    });
  }

  private openRequestedByModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.model.requested_by = item;
      this.model.requested_by_id = item.id;
      this.model.requested_by_name = item.name;
      modalRef.close();
    });
  }

  private handleSelectedItems(selectedItems: any[], index: any) {
    if (!selectedItems || selectedItems.length === 0) return;

    let targetIndex = index;
    if (index === '' || index === undefined) {
      const emptyRowIndex = this.model.items.findIndex(
        (item) => !item.item_id || item.item_id === '',
      );
      targetIndex =
        emptyRowIndex !== -1 ? emptyRowIndex : this.model.items.length;
    }

    selectedItems.forEach((item, i) => {
      const itemIndex = targetIndex + i;

      if (itemIndex >= this.model.items.length) {
        this.model.items.push(this.createEmptyItem());
      }

      this.populateItemData(this.model.items[itemIndex], item);
    });

    this.addInput('');
  }

  private createEmptyItem() {
    return {
      id: '',
      item_id: '',
      item_no: '',
      model: '',
      item_code: '',
      description: '',
      uom_code: '',
      so_qty: '',
      invoice_qty: '',
      remarks: '',
    };
  }

  private populateItemData(targetItem: any, sourceItem: any) {
    targetItem.item_id = sourceItem.id;
    targetItem.item_no = sourceItem.item_no || sourceItem.code;
    targetItem.model = sourceItem.model || '';
    targetItem.item_code = sourceItem.item_code || sourceItem.code;
    targetItem.description = sourceItem.name;
    targetItem.uom_code = sourceItem.uom_name || sourceItem.uom_code;
    if (sourceItem.so_qty !== undefined) targetItem.so_qty = sourceItem.so_qty;
    if (sourceItem.invoice_qty !== undefined)
      targetItem.invoice_qty = sourceItem.invoice_qty;
  }

  /**
 * Open Find Installation Request Modal
 */
private openInstallReqModal(modalRef: any, modalOptions: NgbModalOptions) {
  // Import FindInstallReqComponent at the top of your file
  modalRef = this.mService.open(FindInstallReqComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.customer_id = this.model.customer_id; // Optional: filter by customer
  modalRef.componentInstance.sales_order_id = this.model.sales_order_id; // Optional: filter by SO
  modalRef.componentInstance.selection_type = 'Single'; // or 'multipleSelect'
  modalRef.componentInstance.method = 'InstallReq';
  modalRef.componentInstance.status = 'Open'; // Only show open requests by default
  
  // Subscribe to selected installation request
  modalRef.componentInstance.selectedInstallReq.subscribe((item: any) => {
    this.handleSelectedInstallReq(item);
    modalRef.close();
  });
}

/**
 * Handle Selected Installation Request
 */
private handleSelectedInstallReq(item: any) {
  if (!item) return;

  if (Array.isArray(item)) {
  
    console.log('Multiple installation requests selected:', item);
  
  } else {
   
    console.log('Selected installation request:', item);
    
    this.model.install_request = item;
    this.model.request_id = item.id;
    this.model.request_no = item.request_no;
    this.model.customer_id = item.customer_id;
    this.model.customer_name = item.customer_name;
    this.model.installation_address = item.installation_address;
    this.model.sales_order_id = item.sales_order_id;
    this.model.sales_order_no = item.sales_order_no;
    this.model.sales_employee_id = item.sales_employee_id;
    this.model.sales_employee_name = item.sales_employee_name;
    this.model.priority = item.priority;
    this.model.required_installation_date = item.required_installation_date;
    this.model.contact_number = item.contact_number;
    this.model.email_id = item.email_id;
    
  
    if (item.items && item.items.length > 0) {
      this.model.items = item.items.map((reqItem: any) => ({
        id: reqItem.id,
        item_id: reqItem.item_id,
        item_no: reqItem.item_no,
        item_code: reqItem.item_code,
        description: reqItem.description,
        uom_code: reqItem.uom_code,
        so_qty: reqItem.so_qty,
        invoice_qty: reqItem.invoice_qty || 0,
        remarks: reqItem.remarks || ''
      }));
      

      this.addInput('');
    }
  }
}

  // ==================== FORM SUBMISSION METHODS ====================
  saveFormsubmit(f: NgForm) {
    if (!this.validateForm()) return;

    const itemId = this.model.id;
    itemId ? this.updateItem(this.model) : this.saveItem(this.model);
  }

  private validateForm(): boolean {
    const hasItems = this.model.items.some(
      (item: any) => item.item_id && item.item_id !== '',
    );
    if (!hasItems) {
      this.alertService.showAlert(
        'Warning!',
        'Item should not be left empty.',
        'warning',
      );
      return false;
    }

    // if (!this.model.request_id) {
    //   this.alertService.showAlert(
    //     'Warning!',
    //     'Request is required.',
    //     'warning',
    //   );
    //   return false;
    // }

    return true;
  }

  private saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('install-assign/add', model).subscribe({
      next: (data) => this.handleSaveResponse(data),
      error: () => this.handleSaveError(),
    });
  }

  private updateItem(model: any) {
    this.loadingService.show();
    const updateData = { ...model, items_to_delete: this.itemsToDelete };

    this.apiService
      .post('install-assign/update/' + model.id, updateData)
      .subscribe({
        next: (data) => this.handleUpdateResponse(data),
        error: (error) => this.handleUpdateError(error),
      });
  }

  private handleSaveResponse(data: any) {
    if (data.status === 'success') {
      this.toastr.success(data.message, 'Success');
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  private handleSaveError() {
    this.loadingService.hide();
    this.toastr.error('Error saving installation assignment', 'Error');
  }

  private handleUpdateResponse(data: any) {
    if (data.status === 'success') {
      this.model.items = this.model.items.filter(
        (item) => !item.is_deleted || !this.itemsToDelete.includes(item.id),
      );
      this.itemsToDelete = [];
      this.toastr.success(data.message, 'Success');
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  private handleUpdateError(error: any) {
    console.error('Error updating installation assignment:', error);
    this.loadingService.hide();
  }

  // ==================== ITEM MANAGEMENT METHODS ====================
  markForDeletion(item: any, index: number): void {
    if (item.id && item.id !== '') {
      item.is_deleted = true;
      if (!this.itemsToDelete.includes(item.id)) {
        this.itemsToDelete.push(item.id);
      }
    } else {
      this.model.items.splice(index, 1);
    }
    this.model.items = [...this.model.items];
  }

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) this.itemsToDelete.splice(index, 1);
  }

  // ==================== UTILITY METHODS ====================
  formatNumber(value: any): string {
    return value !== null && value !== undefined
      ? parseFloat(value).toFixed(3)
      : '';
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  // ==================== CONTEXT MENU METHODS ====================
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
        this.modalService.cancelEntryWithReason(
          this,
          'install-assign',
          this.model.id,
          () => { this.getItemData(this.model.id); },
        );
        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'install-assign',
          this.model.id,
          () => {},
        );
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap(
          'install_assign',
          this.model.id,
          'service',
        );
        break;
    }
  }

  // ==================== KEYBOARD & EVENT HANDLERS ====================
  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(
      event,
      this.findNo,
      'install-assign',
    );
    this.model.items.push(this.createEmptyItem());
    this.isReadOnly = true;
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = 'View Installation Assignment';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'install-assign',
    );
  }

  addNewRecord() {
    this.title = 'Add Installation Assignment';
    this.iconButtonService.addNewRecord('install-assign', this, this.model.id);
  }

  previousRecord() {
    this.title = 'View Installation Assignment';
    this.iconButtonService.previousRecord(this.model.id, 'install-assign');
  }

  nextRecord() {
    this.title = 'View Installation Assignment';
    this.iconButtonService.nextRecord(this.model.id, 'install-assign');
  }

  firstRecord() {
    this.title = 'View Installation Assignment';
    this.iconButtonService.firstRecord('install-assign', this.model.id);
  }

  async lastRecord() {
    this.title = 'View Installation Assignment';
    await this.iconButtonService.lastRecord(this.model.id, 'install-assign');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'install-assign');
  }

  async duplicateRecord() {
    this.title = 'Add Installation Assignment';
    await this.iconButtonService.duplicateRecord('install-assign', this.model);
  }

  excelRecord() {
    // this.iconButtonService.excelRecordInstallAssign(this.model, 'install-assign');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'install_assign');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    this.tabService.back('service/install-assign', this.tabId);
  }
}
