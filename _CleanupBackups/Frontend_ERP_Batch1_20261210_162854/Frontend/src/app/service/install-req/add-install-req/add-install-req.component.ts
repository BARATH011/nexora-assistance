import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { Subscription, forkJoin } from 'rxjs';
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
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
import { FindInvoiceComponent } from 'src/app/sales/ar-invoice/find-invoice/find-invoice.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';



// Pipes
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

// Config
import { DattaConfig } from 'src/app/app-config';
import { FindsalesorderComponent } from 'src/app/production/workorder-generation/findsalesorder/findsalesorder.component';

@Component({
  selector: 'app-add-install-req',
  templateUrl: './add-install-req.component.html',
  styleUrls: ['./add-install-req.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddInstallReqComponent {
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
  @Input() modalRef?: any;
  @Input() viewMode = false;
  EDITABLE = ['Open','Pending'];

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
    { name: 'Back', onclickevent: () => this.back() }
  ];


  // ==================== MODEL & STATE ====================
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
      uom_code: '', so_qty: '', invoice_qty: '', remarks: ''
    }]

  };

  // ==================== COMPONENT STATE VARIABLES ====================
  inputValue: string = '';
  isReadOnly: boolean = true;
  print_flg: boolean;
  loading = false;
  returnUrl: string | undefined;
  errors: Array<string> = [];
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;
  engineersToDelete: any[] = [];
  btnName: any;
  // is_disabled: boolean = false;
  itemsToDelete: any[] = [];
  default_tax_code: string;
  private subscription: Subscription;
  assignedTeam_Lead: any[] = [];
  selectedTeamLeadId: any = null;
  selectedTeamLeadName: string = '';


  // ==================== LISTS & DROPDOWN DATA ====================
  customer_list: any = [];
  sales_order_list: any = [];
  branch_list: any = [];
  item_list: any = [];
  uom_group_list: any = [];
  contact_person_list: any = [];
  tax_group_list: any = [];

  // ==================== ASSIGNED ENGINEER PROPERTIES ====================
  // Add these properties with your other properties
  assignedEngineers: any[] = [];
  employee_list: any[] = [];
  engineerSearchResults: any[][] = [];
  activeEngineerDropdownIndex: number = -1;
  activeEngineerHighlightIndex: number = -1;
  dropdownPosition = { top: 0, left: 0, width: 0 };
  itemSearchResults: any[][] = [];
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;

  // ==================== USER & CONFIG DATA ====================
  fileUrl = DattaConfig.fileUrl;
  types = "install_req";
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  restrictEditToWarranty: boolean = false;
  restrictEditToNoofVisist: boolean = false;
  restrictedupdate: boolean = false;
  restrictedupdateforvisits: boolean = false;

  // ==================== FORM ====================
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

  installReqForm!: FormGroup;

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
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
  }

  // ==================== LIFECYCLE HOOKS ====================
  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    this.initializeForm();
      if (this.modalRef && this.itemId) {
    this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
  }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] && this.itemId && !this.modalRef) {
    this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
  }
  }
  
  setupViewMode(itemId: number) {
  this.editMode = true;
  this.viewMode = true;
  this.title = 'View Installation Request';
  this.getItemData(itemId);
}

  // Copy To → Installation Completion: the completion add page reads this id and pre-fills itself
  async copyToInstallCompletion(): Promise<void> {
    if (!this.model?.id) return;
    sessionStorage.setItem('copy_to_install_completion', String(this.model.id));
    const { AddInstallCompletionComponent } = await import(
      '../../install-completion/add-install-completion/add-install-completion.component'
    );
    this.tabService.changeMenuType(
      'Add Installation Completion',
      AddInstallCompletionComponent,
      'service/install-completion/add',
      0,
      6208
    );
     this.modalRef?.close();
  }

  ngOnDestroy() {
    if (this.subscription) this.subscription.unsubscribe();
  }

  // ==================== INITIALIZATION METHODS ====================
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
       if (data && !this.viewMode) {     // ignore First/Next/Prev from the tab behind the modal
      this.model = data;
      this.initializeContextMenus();
    }
    });
  }

  private initializeForm() {
    this.installReqForm = this.fb.group({
      request_date: [''],
      branch_id: ['']
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('install_req', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('install_req', this.model);
  }

  get canEdit(): boolean {
  return !this.viewMode && this.EDITABLE.includes(this.model.status);
}
get is_disabled(): boolean {
  return !this.canEdit;
}
  // ==================== MODE SETUP METHODS ====================
  setupAddMode() {
    this.selectedTeamLeadId = null;
    this.selectedTeamLeadName = '';
    // this.is_disabled = false;
    this.restrictEditToWarranty = false;
    this.restrictEditToNoofVisist = false;
    this.restrictedupdate = false;
    this.restrictedupdateforvisits = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    console.log('login', this.login_user)
    console.log('uer id', this.login_user?.id, 'name', this.login_user?.name)
    const preparedByName = this.login_user?.name
      || `${this.login_user?.first_name || ''} ${this.login_user?.last_name || ''}`.trim();

    this.model = {
      status: 'Open',
      branch_id: this.default_branch_id,
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      request_date: this.current_date.toISOString().slice(0, 10),
      site_ready_for_install: '',
      priority: '',
      prepared_by: { ...this.login_user, name: preparedByName },
      prepared_by_id: this.login_user?.id || null,
      prepared_by_name: this.login_user?.name || '',
      items: [{
        id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
        uom_code: '', so_qty: '', invoice_qty: '', remarks: ''
      }],

      assigned_engineers: []
    };

    // Clear and initialize engineers with one empty row
    this.assignedEngineers = [];
    this.engineerSearchResults = [];
    this.engineersToDelete = [];

    // Add the first empty engineer row (this will show on init)
    this.addEngineerRow();
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId: number) {
    this.editMode = true;
    this.btnName = "Update";
    this.restrictEditToWarranty = true;
    this.restrictEditToNoofVisist = true;
    this.restrictedupdate = true;
    this.restrictedupdateforvisits = true;
    this.getItemData(itemId);
    this.loadAssignedEngineersFromModel();
  }

  // ==================== DATA FETCHING METHODS ====================
  private getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(data => {
      const dataList = data.data;
      this.uom_group_list = dataList?.uom_group_list;
      this.item_list = dataList?.item_list;
      this.branch_list = dataList?.company_list;
      this.tax_group_list = dataList?.output_taxgroup_list;
    });
  }

  private fetchAdditionalData() {
    this.warehouseService.getSalesempList().subscribe();
  }

  private getItemData(itemId: number) {
    this.apiService.get('install-req/' + itemId).subscribe(data => {
      this.model = data.data;
      if (this.model.site_ready_for_install !== null && this.model.site_ready_for_install !== undefined) {
        this.model.site_ready_for_install = String(this.model.site_ready_for_install);
      } else {
        this.model.site_ready_for_install = '';
      }

      // Ensure sales_employee has a .name the template can bind to
      if (!this.model.sales_employee?.name) {
        const empName = this.model.sales_employee_name
          || this.model.sales_employee?.name
          || '';
        this.model.sales_employee = {
          id: this.model.sales_employee_id ?? this.model.sales_employee?.id ?? null,
          name: empName
        };
      }

      // Ensure prepared_by has a .name the template can bind to
      if (!this.model.prepared_by?.name) {
        const preparedName = this.model.prepared_by_name
          || this.model.prepared_by?.name
          || '';
        this.model.prepared_by = {
          id: this.model.prepared_by_id ?? this.model.prepared_by?.id ?? null,
          name: preparedName
        };
      }
      this.addInput('');
      this.loadAssignedEngineersFromModel();
      this.initializeContextMenus();
    });
  }

  private getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', {
      code_type: this.model.branch_id,
      menu_id: this.menuId
    }).subscribe(data => {
      if (data.data != '') {
        this.model.request_no = data.data;
      } else {
        this.model.request_no = '';
        this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
      }
    });
  }


  // ==================== FORM & ITEM MANAGEMENT METHODS ====================
  addInput(item: any) {
     if (!this.canEdit) return;
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push(this.createEmptyItem());
    }
  }

  onInputChange(event: any, index: number, field: string) {
    const inputValue = event?.target?.value || '';
    this.model.items[index][field] = inputValue;
  }

  get activeItems() {
    const active = this.model.items?.filter(i => !i.is_deleted) || [];
    const hasEmptyRow = active.some(item => !item.item_id || item.item_id === '');

    if (!hasEmptyRow) {
      active.push({
        id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
        uom_code: '', so_qty: '', invoice_qty: '', remarks: '', is_deleted: false
      });
    }

    return active;
  }

  private createEmptyItem() {
    return {
      id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
      uom_code: '', so_qty: '', invoice_qty: '', remarks: ''
    };
  }

  // ==================== CUSTOMER & SALES ORDER HANDLING METHODS ====================
  private setDefaultContactPerson(): void {
    const c = this.model.customer;
    const persons: any[] = c?.contactPersons || [];

    // default contact if one is flagged, otherwise the first one
    const contact = persons.find((p: any) => p.is_default === 1) || persons[0];

    if (contact) {
      this.model.contact_person_id = contact.id;
      this.model.contact_person_name = contact.name
        || `${contact.first_name || ''} ${contact.last_name || ''}`.trim();
      // contact's own numbers first, then fall back to the customer's
      this.model.contact_number = contact.mobile || contact.tel || c?.mobile || c?.telephone || '';
      this.model.email_id = contact.email || c?.email || '';
    } else {
      // no contact persons at all: use the customer's own details
      this.model.contact_person_id = null;
      this.model.contact_person_name = c?.contact_person || c?.name || '';
      this.model.contact_number = c?.mobile || c?.telephone || '';
      this.model.email_id = c?.email || '';
    }
  }


  private getDefaultInstallationAddress(c: any): string {
    const shipping: any[] = c?.shipping_addresses || [];
    const billing: any[] = c?.billing_addresses || [];

    const ship = shipping.find((a: any) => a.is_default === 1) || shipping[0];
    if (ship?.address) return ship.address;

    // optional last resort: billing address, then a flat address field
    const bill = billing.find((a: any) => a.is_default === 1) || billing[0];
    return bill?.address || c?.address || '';
  }

  loadCustomerDetails(customer: any) {
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;
    this.model.installation_address = this.getDefaultInstallationAddress(customer);
    this.setDefaultContactPerson();
  }



  loadSalesEmployeeDetails(employee: any) {
    this.model.sales_employee = employee;
    this.model.sales_employee_id = employee.id;
    this.model.sales_employee_name = employee.name;
  }

  loadRequestedByDetails(employee: any) {
    this.model.prepared_by = employee;
    this.model.prepared_by_id = employee.id;
    this.model.prepared_by_name = employee.name;
  }

  // ==================== TAX METHODS ====================
  updateExistingItemsTaxCode(): void {
    if (!this.model.items || this.model.items.length === 0) return;

    let newTaxCode = '';

    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
      const nilTax = this.tax_group_list?.find(t => parseFloat(t.rate_percentage) === 0);
      newTaxCode = nilTax ? nilTax.id : '';
    } else {
      newTaxCode = this.default_tax_code || localStorage.getItem('default_tax_code') || '';
    }

    if (!newTaxCode) return;

    let updatedCount = 0;
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        item.tax_code = newTaxCode;
        item.tax_rate = this.getTaxRate(newTaxCode);
        updatedCount++;
      }
    });
  }

  getTaxRate(code: any): string {
    const taxGroup = this.tax_group_list.find(item => item.id == code);
    return taxGroup ? taxGroup.rate_percentage : '';
  }

  // ==================== Assigned Engineers ====================
  private loadEngineerList(): void {
    this.apiService.get('/employees/Engineers').subscribe({
      next: (data: any) => {
        if (data.status === 'success') {
          this.employee_list = data.data || [];
          console.log('Loaded engineers:', this.employee_list);
        }
      },
      error: (error) => {
        console.error('Error loading engineers:', error);
      }
    });
  }

  addEngineerRow(): void {
    if (this.viewMode) return; 
    // Check if there's already an empty row (id is null or empty string)
    const hasEmptyRow = this.assignedEngineers.some(e => !e.emp_id || e.id === null || e.emp_id === '');
    const hasEmptyEmpRow = this.assignedEngineers.some(e => !e.emp_id);
    console.log('hasEmptyRow & hasEmptyEmpRow', hasEmptyEmpRow, hasEmptyRow)
    if (!hasEmptyEmpRow) {
      this.assignedEngineers.push({
        id: null,
        emp_id: null,
        emp_no: '',
        // name: '',
        emp_name: '',
        // hod_name: '',
        team_lead_id: this.selectedTeamLeadId,
        team_lead: this.selectedTeamLeadName,
        manager_id: null,
        is_new: true
      });
    }
  }

  updateDropdownPosition(inputEl: HTMLInputElement): void {
    const rect = inputEl.getBoundingClientRect();
    this.dropdownPosition = {
      top: rect.bottom + window.scrollY,
      left: rect.left + window.scrollX,
      width: rect.width
    };
  }

  onItemSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();

    if (!query || query.length < 1) {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      return;
    }

    // Filter items
    const results = this.item_list?.filter((item: any) => {
      const itemNo = (item.item_no || '').toString().toLowerCase();
      const itemName = (item.name || '').toString().toLowerCase();
      return itemNo.includes(query) || itemName.includes(query);
    }) || [];

    // Exclude already selected items
    const selectedIds = this.model.items
      .filter((_: any, i: number) => i !== index && !_.is_deleted && _.item_id)
      .map((item: any) => item.item_id)
      .filter((id: any) => id);

    this.itemSearchResults[index] = results
      .filter((item: any) => !selectedIds.includes(item.id))
      .slice(0, 50);

    if (this.itemSearchResults[index].length > 0) {
      this.activeDropdownIndex = index;
      this.activeDropdownHighlightIndex = -1;
      const inputEl = event.target as HTMLInputElement;
      this.updateDropdownPosition(inputEl);
    } else {
      this.activeDropdownIndex = -1;
    }
  }
  selectItemFromSearch(selectedItem: any, index: number): void {
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;

    if (index < this.model.items.length) {
      this.model.items[index].item_id = selectedItem.id;
      this.model.items[index].item_no = selectedItem.item_no;
      this.model.items[index].description = selectedItem.name;
      this.model.items[index].item_code = selectedItem.item_code || selectedItem.code;
      this.model.items[index].model = selectedItem.model || '';
      this.model.items[index].uom_code = selectedItem.uom_name || selectedItem.uom_code;
    }
  }
  hideDropdown(index: number): void {
    setTimeout(() => {
      if (this.activeDropdownIndex === index) {
        this.itemSearchResults[index] = [];
        this.activeDropdownIndex = -1;
        this.activeDropdownHighlightIndex = -1;
      }
    }, 200);
  }
  private loadAssignedEngineersFromModel(): void {
    if (this.model.assigned_engineers && this.model.assigned_engineers.length > 0) {
      this.assignedEngineers = this.model.assigned_engineers.map((eng: any) => ({
        ...eng,
        is_new: false
      }));
      const existing = this.assignedEngineers.find(e => e.team_lead_id);
      if (existing) {
        this.selectedTeamLeadId = existing.team_lead_id;
        this.selectedTeamLeadName = existing.team_lead;
      }
      this.addEngineerRow();
    } else {
      this.assignedEngineers = [];
      this.addEngineerRow();
    }
  }



  onEngineerSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();

    if (!query || query.length < 1) {
      this.engineerSearchResults[index] = [];
      this.activeEngineerDropdownIndex = -1;
      return;
    }
    const results = this.employee_list?.filter((emp: any) => {
      const empCode = (emp.code || emp.emp_no || '').toString().toLowerCase();
      const empName = (emp.name || '').toString().toLowerCase();
      return empCode.includes(query) || empName.includes(query);
    }) || [];

    // Exclude already selected engineers
    const selectedIds = this.assignedEngineers
      .filter(e => e.id)
      .map(e => e.id);

    this.engineerSearchResults[index] = results
      .filter((emp: any) => !selectedIds.includes(emp.id))
      .slice(0, 50);

    if (this.engineerSearchResults[index].length > 0) {
      this.activeEngineerDropdownIndex = index;
      this.activeEngineerHighlightIndex = -1;
      const inputEl = event.target as HTMLInputElement;
      this.updateDropdownPosition(inputEl);
    } else {
      this.activeEngineerDropdownIndex = -1;
    }
  }

  selectEngineerFromSearch(selectedEmp: any, index: number): void {
    // Clear the dropdown
    this.engineerSearchResults[index] = [];
    this.activeEngineerDropdownIndex = -1;

    // Get the HOD name for this employee
    let hodName = '';
    let teamLead = '';
    if (selectedEmp.hod_id) {
      const hod = this.employee_list.find((e: any) => e.id === selectedEmp.hod_id);
      teamLead = hod ? hod.name : '';
      hodName = hod ? hod.name : '';
    } else if (selectedEmp.team_lead) {
      teamLead = selectedEmp.team_lead;
    } else if (selectedEmp.manager_id) {
      const manager = this.employee_list.find((e: any) => e.id === selectedEmp.manager_id);
      teamLead = manager ? manager.name : '';
    }

    // Update the engineer at the specified index
    if (index < this.assignedEngineers.length) {
      this.assignedEngineers[index] = {
        id: null,
        emp_id: selectedEmp.id,
        emp_name: selectedEmp.name,
        team_lead_id: this.selectedTeamLeadId,
        team_lead: this.selectedTeamLeadName,
        manager_id: selectedEmp.manager_id,
        emp_no: selectedEmp.emp_no || selectedEmp.code,
        is_new: false
      };
    } else {
      // Add new engineer
      this.assignedEngineers.push({
        id: null,
        emp_id: selectedEmp.id,
        emp_name: selectedEmp.name,
        team_lead: selectedEmp.team_lead || '',
        manager_id: selectedEmp.manager_id,
        emp_no: selectedEmp.emp_no || selectedEmp.code,
        is_new: false
      });
    }

    console.log('emp_no', selectedEmp.emp_no);

    // Add a new empty row if needed
    this.addEngineerRow();

    // Update the model
    this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
  }

  removeEngineer(index: number): void {
    if (!this.canEdit) return;
    const engineer = this.assignedEngineers[index];


    if (engineer.id && engineer.id !== null && engineer.id !== undefined && engineer.id !== '') {
      console.log('engg id', engineer.id)
      this.apiService.get('install-req/deleteEngg/' + engineer.id)
        .subscribe({
          next: (data: any) => {
            if (data.status === 'success') {
              this.alertService.showAlert('Deleted!', 'Engineer has been deleted.', 'success');
              // Remove from the list after successful deletion
              this.assignedEngineers.splice(index, 1);
              this.assignedEngineers = [...this.assignedEngineers];
              // Update the model
              this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
            } else {
              this.alertService.showAlert('Warning!', data.message || 'Failed to delete engineer.', 'error');
            }
          },
          error: (error) => {
            console.error('Error deleting engineer:', error);
            // Optionally, you can still remove it from UI if you want
            this.alertService.showAlert('Deleted!', 'Engineer has been deleted.', 'success');
            this.assignedEngineers.splice(index, 1);
            this.assignedEngineers = [...this.assignedEngineers];
            this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
          }
        });
    } else {
      // It's a new engineer (not saved to database yet), just remove from the list
      this.assignedEngineers.splice(index, 1);
      this.assignedEngineers = [...this.assignedEngineers];
      // Update the model
      this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
    }
  }


  hideEngineerDropdown(index: number): void {
    setTimeout(() => {
      if (this.activeEngineerDropdownIndex === index) {
        this.engineerSearchResults[index] = [];
        this.activeEngineerDropdownIndex = -1;
        this.activeEngineerHighlightIndex = -1;
      }
    }, 200);
  }

  //   private getFindItemDataMultiple(itemIds: any[], type: any): void {
  //   if (!itemIds || itemIds.length === 0) return;

  //   let url = "";
  //   if (type == "enquiry") url = 'salesenquiry';
  //   else if (type == "quotation") url = 'salesquotation';
  //   else if (type == "orders") url = 'salesorder';
  //   else if (type == "return") url = 'salesreturnrequest';
  //   else if (type == "invoice") url = 'salesinvoice';

  //   const requests = itemIds.map(id => this.apiService.post(url, id));

  //   forkJoin(requests).subscribe({
  //     next: (responses: any[]) => {
  //       const invoiceNos: string[] = [];
  //       const combinedItems: any[] = [];
  //       let lastParentData: any = null;

  //       responses.forEach((data: any) => {
  //         const parentData = data.parentData;
  //         const res = data.data;
  //         lastParentData = parentData; // header-level fields come from the last one selected

  //         let document_no = '';
  //         if (type == "return") document_no = parentData.return_no;
  //         else if (type == "invoice") document_no = parentData.invoice_no;
  //         if (document_no) invoiceNos.push(document_no);

  //         const items = Array.isArray(res) ? res : [res];
  //         items.forEach((item: any) => {
  //           item.base_type = type == "return" ? "Return" : "Invoice";
  //           item.base_id = type == "return" ? item.return_id : item.invoice_id;
  //           item.base_line_id = item.id;
  //           item.id = '';
  //           item.quantity = item.remaining_qty;
  //           item.tax_code = item.tax_code || this.default_tax_code;
  //           item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
  //           item.motor_warranty_period_start_date = item.motor_warranty !== 1 ? parentData.invoice_date : 'N/A';
  //           item.other_parts_warranty_period_start_date = item.other_parts_warranty !== 1 ? parentData.invoice_date : 'N/A';
  //           item.mrp_unit_price = item.mrp_unit_price || item.unit_price;
  //           item.sold_price = item.sold_price || item.unit_price;
  //           combinedItems.push(item);
  //         });
  //       });

  //       if (lastParentData) {
  //         this.model.location_id = lastParentData.location_id;
  //         this.model.contact_person_id = lastParentData.contact_person_id;
  //         this.model.customer_ref_no = lastParentData.customer_ref_no;
  //         this.model.customer_order_no = lastParentData.customer_order_no;
  //         this.model.payment_term_id = lastParentData.payment_term_id;
  //         this.model.branch_id = lastParentData.branch_id;
  //         this.model.branch_showroom_id = lastParentData.branch_showroom_id;
  //         this.model.narration = lastParentData.narration;
  //         this.model.sales_emp_id = lastParentData.sales_emp_id;
  //         this.model.discount_percent = lastParentData.discount_percent;
  //         this.model.discount = lastParentData.discount;
  //         this.model.round_off = lastParentData.round_off;
  //         this.model.freight = lastParentData.freight;
  //         this.model.tax = lastParentData.tax;
  //         this.model.total = lastParentData.total;
  //         this.model.freight_charges = lastParentData.freight_charges;
  //         this.model.freight_tax_amount = lastParentData.freight_tax_amount;
  //         this.model.motor_warranty = lastParentData.motor_warranty;
  //         this.model.other_parts_warranty = lastParentData.other_parts_warranty;
  //         this.model.consumable_warranty = lastParentData.consumable_warranty;
  //       }

  //       // comma-separated invoice numbers, regardless of how many were picked
  //       this.model.invoice_no = invoiceNos.join(', ');
  //       this.model.remarks = `Based on Sales ${type} ${invoiceNos.join(', ')}.\n${lastParentData?.remarks || ''}`;

  //       this.model.items = combinedItems;
  //       console.log('Final combined items:', this.model);
  //     },
  //     error: (error) => {
  //       console.error('Error fetching invoice data:', error);
  //       this.toastr.error('Failed to load invoice details', 'Error');
  //     }
  //   });
  // }
  private getFindItemDataMultiple(itemIds: any, type: any): void {
    // Validate and extract IDs
    let ids: number[] = [];

    if (Array.isArray(itemIds)) {
      ids = itemIds.map(item => {
        if (typeof item === 'object' && item !== null) {
          return item.id || item.ID || null;
        }
        return item;
      }).filter(id => id !== null && id !== undefined && !isNaN(id));
    } else if (typeof itemIds === 'number') {
      ids = [itemIds];
    } else if (typeof itemIds === 'object' && itemIds !== null) {
      ids = [itemIds.id || itemIds.ID].filter(id => id !== null && id !== undefined && !isNaN(id));
    } else {
      const strIds = String(itemIds).split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
      ids = strIds;
    }

    if (ids.length === 0) {
      console.error('No valid IDs found', itemIds);
      this.toastr.error('No valid invoice IDs selected', 'Error');
      return;
    }

    console.log('Fetching data for IDs:', ids);

    let url = "";
    if (type == "enquiry") url = 'salesenquiry';
    else if (type == "quotation") url = 'salesquotation';
    else if (type == "orders") url = 'salesorder';
    else if (type == "return") url = 'salesreturnrequest';
    else if (type == "invoice") url = 'salesinvoice';

    // Create an array of observables, each passing an object with the ID
    const requests = ids.map(id => {
      // Pass the ID as an object property
      return this.apiService.post(url, { id: id });
    });

    this.loadingService.show();

    forkJoin(requests).subscribe({
      next: (responses: any[]) => {
        console.log('All responses:', responses);
        this.loadingService.hide();

        // Process the responses
        const invoiceNos: string[] = [];
        const combinedItems: any[] = [];
        let lastParentData: any = null;
        const salesEmpMap = new Map<number, string>();

        responses.forEach((data: any) => {
          const parentData = data.parentData;
          const res = data.data;
          lastParentData = parentData;

          if (parentData?.sales_emp_id) {
            salesEmpMap.set(Number(parentData.sales_emp_id), parentData.sales_employee_name);
          }

          let document_no = '';
          if (type == "return") document_no = parentData.return_no;
          else if (type == "invoice") document_no = parentData.invoice_no;
          if (document_no) invoiceNos.push(document_no);

          const items = Array.isArray(res) ? res : [res];
          items.forEach((item: any) => {
            item.base_type = type == "return" ? "Return" : "Invoice";
            item.base_id = type == "return" ? item.return_id : item.invoice_id;
            item.base_line_id = item.id;
            item.id = '';
            item.quantity = item.remaining_qty;
            item.tax_code = item.tax_code || this.default_tax_code;
            item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
            // Kept on the item so a later warranty type change (onWarrantyHeaderChange)
            // recalculates from the source invoice date, not today's date.
            item.warranty_base_date = parentData.invoice_date;
            item.motor_warranty_period_start_date = item.motor_warranty !== 1 ? parentData.invoice_date : 'N/A';
            item.motor_warranty_period_end_date = this.calculateWarrantyEndDate(item.motor_warranty, parentData.invoice_date);
            item.other_parts_warranty_period_start_date = item.other_parts_warranty !== 1 ? parentData.invoice_date : 'N/A';
            item.other_parts_warranty_period_end_date = this.calculateWarrantyEndDate(item.other_parts_warranty, parentData.invoice_date);
            item.mrp_unit_price = item.mrp_unit_price || item.unit_price;
            item.sold_price = item.sold_price || item.unit_price;
            if (lastParentData.motor_warranty || lastParentData.other_parts_warranty || lastParentData.consumable_warranty) {
              this.restrictEditToWarranty = true;
              this.restrictedupdate = true;
            }
             if (lastParentData.allowed_visit) {
              this.restrictEditToNoofVisist = true;
              this.restrictedupdateforvisits = true;
            }   
            combinedItems.push(item);
          });
        });

        if (lastParentData) {
          this.model.location_id = lastParentData.location_id;
          this.model.contact_person_id = lastParentData.contact_person_id;
          this.model.contact_person_name = lastParentData.contact_person_name;
          this.model.contact_number = lastParentData.mobile;
          this.model.email_id = lastParentData.contact_person_email;
          this.model.customer_ref_no = lastParentData.customer_order_no;
          this.model.sales_order_no = lastParentData.customer_order_no;
          this.model.invoice_id = lastParentData.id;
          this.model.customer_order_no = lastParentData.customer_order_no;
          this.model.payment_term_id = lastParentData.payment_term_id;
          this.model.branch_id = lastParentData.branch_id;
          this.model.branch_showroom_id = lastParentData.branch_showroom_id;
          this.model.narration = lastParentData.narration;
          this.model.discount_percent = lastParentData.discount_percent;
          this.model.discount = lastParentData.discount;
          this.model.round_off = lastParentData.round_off;
          this.model.freight = lastParentData.freight;
          this.model.tax = lastParentData.tax;
          this.model.total = lastParentData.total;
          this.model.freight_charges = lastParentData.freight_charges;
          this.model.freight_tax_amount = lastParentData.freight_tax_amount;
          this.model.motor_warranty = lastParentData.motor_warranty;
          this.model.other_parts_warranty = lastParentData.other_parts_warranty;
          this.model.consumable_warranty = lastParentData.consumable_warranty;

          // If every selected invoice belongs to the same sales employee, show that
          // employee regardless of which invoice happened to load last. When the
          // selected invoices belong to different sales employees, fall back to the
          // last invoice's employee so the field is never left unset.
          if (salesEmpMap.size === 1) {
            const [empId, empName] = Array.from(salesEmpMap.entries())[0];
            this.model.sales_emp_id = empId;
            this.model.sales_employee_id = empId;
            this.model.sales_employee = { id: empId, name: empName };
          } else {
            this.model.sales_emp_id = lastParentData.sales_emp_id;
            this.model.sales_employee_id = lastParentData.sales_emp_id;
            this.model.sales_employee = { id: lastParentData.sales_emp_id, name: lastParentData.sales_employee_name };
          }

          this.model.installation_address = lastParentData.customer_default_address || this.model.installation_address;
          this.model.order_id = lastParentData.order_id || this.model.order_id;
        }

        this.model.invoice_no = invoiceNos.join(', ');
        this.model.remarks = `Based on Sales ${type} ${invoiceNos.join(', ')}.\n${lastParentData?.remarks || ''}`;
        this.model.items = combinedItems;

        console.log('Final combined items:', this.model);
        this.toastr.success(`Loaded ${combinedItems.length} items from ${invoiceNos.length} invoice(s)`, 'Success');
      },
      error: (error) => {
        console.error('Error fetching invoice data:', error);
        this.loadingService.hide();
        this.toastr.error('Failed to load invoice details', 'Error');
      }
    });
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  viewCustomerDetails(): void {
    if (!this.model.customer_id) {
      this.alertService.showAlert('Warning', 'No customer selected to view.', 'warning');
      return;
    }

    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }


  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      url = 'salesenquiry';
    }
    else if (type == "quotation") {
      url = 'salesquotation';
    }
    else if (type == "orders") {
      url = 'salesorder';
    }
    else if (type == "return") {
      url = 'salesreturnrequest';
    }
    else if (type == "invoice") {
      url = 'salesinvoice';
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          let document_no;
          if (type == "enquiry") {
            delete res.enquiry_no;
            delete res.enquiry_date;
          }
          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
          }
          else if (type == "return") {
            document_no = parentData.return_no;
          }
          else if (type == "invoice") {
            document_no = parentData.invoice_no;
          }
          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.contact_person_name = parentData.contact_person_name;
          this.model.contact_number = parentData.mobile;
          this.model.email_id = parentData.contact_person_email;
          this.model.customer_ref_no = parentData.customer_order_no;
          this.model.sales_order_no = parentData.customer_order_no;
          this.model.customer_order_no = parentData.customer_order_no;
          this.model.payment_term_id = parentData.payment_term_id;
          this.model.branch_id = parentData.branch_id;
          this.model.branch_showroom_id = parentData.branch_showroom_id;
          this.model.narration = parentData.narration;
          this.model.sales_emp_id = parentData.sales_emp_id;
          this.model.sales_employee_id = parentData.sales_emp_id;
          this.model.sales_employee = { id: parentData.sales_emp_id, name: parentData.sales_employee_name };
          this.model.invoice_id = parentData.id;
          this.model.invoice_no = parentData.invoice_no;
          this.model.discount_percent = parentData.discount_percent;
          this.model.discount = parentData.discount;
          this.model.round_off = parentData.round_off;
          this.model.freight = parentData.freight;
          this.model.tax = parentData.tax;
          this.model.total = parentData.total;
          this.model.freight_charges = parentData.freight_charges;
          this.model.freight_tax_amount = parentData.freight_tax_amount;
          this.model.motor_warranty = parentData.motor_warranty;
          this.model.other_parts_warranty = parentData.other_parts_warranty;
          this.model.consumable_warranty = parentData.consumable_warranty;
          this.model.remarks = `Based on Sales Invoice ${parentData.invoice_no}.\n${parentData.remarks || ''}`;
          // this.model.invoice_id = parentData.id;
          if (parentData.motor_warranty || parentData.other_parts_warranty || parentData.consumable_warranty) {
            this.restrictEditToWarranty = true;
            this.restrictedupdate = true;
          }
          if (parentData.allowed_visit) {
            this.restrictEditToNoofVisist = true;
            this.restrictedupdateforvisits = true;
          }
          this.model.items = res;

          // Use forEach with index parameter
          this.model.items.forEach((item, index) => {
            if (type == "return") {
              item.base_type = "Return";
              item.base_id = item.return_id;
            }
            else if (type == "invoice") {
              item.base_type = "Invoice";
              item.base_id = item.invoice_id;
            }

            item.base_line_id = item.id;
            item.id = '';
            item.quantity = item.remaining_qty;
            item.item_id = item.item_id;
            item.unit_price = item.unit_price;
            item.tax_code = item.tax_code || this.default_tax_code;
            item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
            // Kept on the item so a later warranty type change (onWarrantyHeaderChange)
            // recalculates from the source invoice date, not today's date.
            item.warranty_base_date = parentData.invoice_date;
            item.motor_warranty_period_start_date = item.motor_warranty !== 1 ? parentData.invoice_date : 'N/A';
            item.motor_warranty_period_end_date = this.calculateWarrantyEndDate(item.motor_warranty, parentData.invoice_date);
            item.other_parts_warranty_period_start_date = item.other_parts_warranty !== 1 ? parentData.invoice_date : 'N/A';
            item.other_parts_warranty_period_end_date = this.calculateWarrantyEndDate(item.other_parts_warranty, parentData.invoice_date);

            // Ensure sold price / mrp carry over correctly from source document
            item.mrp_unit_price = item.mrp_unit_price || item.unit_price;
            item.sold_price = item.sold_price || item.unit_price;

            //    let motorWarrantyEndDate: string | null = null;
            // let otherPartsWarrantyEndDate: string | null = null;
            //    if (item.motor_warranty) {
            //   motorWarrantyEndDate = this.calculateWarrantyEndDate(item.motor_warranty);
            // }


            // if (item.other_parts_warranty) {
            //   otherPartsWarrantyEndDate = this.calculateWarrantyEndDate(item.other_parts_warranty);
            // }

            // Use the new calculation method instead of old calculateTotal
            // this.calculateLineTotals(index, true);
          });

          this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";
          console.log("Final items:", this.model);
          // this.updateGrandTotal();
        }
      );
  }

  private calculateWarrantyEndDate(warrantyId: string | number, baseDate?: string): string {
    if (!warrantyId) return '';
    const id = typeof warrantyId === 'string' ? parseInt(warrantyId) : warrantyId;
    if (id === 1) return 'N/A';

    let selectedPeriod = this.motor_warranty_period_list.find(p => p.id === id)
      || this.other_parts_warranty_period_list.find(p => p.id === id)
      || this.consumable_warranty_period_list.find(p => p.id === id);

    if (!selectedPeriod) return '';

    const periodValue = parseInt(selectedPeriod.name);
    const periodType = selectedPeriod.name.includes('Year') ? 'years' : 'months';

    const startDate = baseDate ? new Date(baseDate) : new Date();
    let endDate = new Date(startDate);

    if (periodType === 'years') {
      endDate.setFullYear(endDate.getFullYear() + periodValue);
    } else if (periodType === 'months') {
      endDate.setMonth(endDate.getMonth() + periodValue);
    }

    return this.formatDate(endDate);
  }

  onWarrantyHeaderChange(selectedId: string, type: string) {
    let selectedPeriod;
    if (type === 'motor') {
      selectedPeriod = this.motor_warranty_period_list.find(p => p.id === parseInt(selectedId));
    } else if (type === 'other_parts') {
      selectedPeriod = this.other_parts_warranty_period_list.find(p => p.id === parseInt(selectedId));
    }

    if (selectedPeriod) {
      const periodValue = parseInt(selectedPeriod.name);
      const periodType = selectedPeriod.name.includes('Year') ? 'years' : 'months';

      this.model.items.forEach((item: any) => {
        if (item.item_id && item.item_id !== '') {
          // Items copied from a Sales Invoice carry their own warranty_base_date
          // (the invoice date) so the warranty period recalculates from that,
          // not from today. Falls back to request_date/today only when an item
          // has no source document (e.g. a manually added line).
          const startDate = item.warranty_base_date || this.model.request_date || this.current_date.toISOString().slice(0, 10);
          const endDate = new Date(startDate);
          if (periodType === 'years') {
            endDate.setFullYear(endDate.getFullYear() + periodValue);
          } else if (periodType === 'months') {
            endDate.setMonth(endDate.getMonth() + periodValue);
          }

          let formattedStartDate: string;
          let formattedEndDate: string;
          if (String(selectedId) === "1") {
            formattedStartDate = 'N/A';
            formattedEndDate = 'N/A';
          } else {
            formattedStartDate = this.formatDate(new Date(startDate));
            formattedEndDate = this.formatDate(endDate);
          }

          if (type === 'motor') {
            item.motor_warranty_period_start_date = formattedStartDate;
            item.motor_warranty_period_end_date = formattedEndDate;
          } else if (type === 'other_parts') {
            item.other_parts_warranty_period_start_date = formattedStartDate;
            item.other_parts_warranty_period_end_date = formattedEndDate;
          }
        }
      });
    }
  }
  applyHeaderWarrantyToItems(): void {
    if (!this.model.items || this.model.items.length === 0) return;

    const motorWarranty = this.model.motor_warranty;
    const otherPartsWarranty = this.model.other_parts_warranty;
    const consumableWarranty = this.model.consumable_warranty;

    this.model.items.forEach((item: any) => {

      if (item.item_id && item.item_id !== '') {
        if (motorWarranty !== undefined && motorWarranty !== null) {
          item.motor_warranty = motorWarranty;
          this.onWarrantyHeaderChange(this.model.motor_warranty, 'motor')
        }
        if (otherPartsWarranty !== undefined && otherPartsWarranty !== null) {
          item.other_parts_warranty = otherPartsWarranty;
          this.onWarrantyHeaderChange(this.model.other_parts_warranty, 'other_parts')

        }
        if (consumableWarranty !== undefined && consumableWarranty !== null) {
          item.consumable_warranty = consumableWarranty;
        }
      }
    });
  }

  onHeaderWarrantyChange(): void {
     if (!this.canEdit) return;
    this.alertService.showConfirm(
      'Apply Warranty to All Items?',
      'Do you want to apply the selected header warranty to all existing line items?'
    ).then((result) => {
      if (result.isConfirmed) {
        this.applyHeaderWarrantyToItems();
        this.toastr.success('Warranty applied to all line items');
      }
    });
  }

  private openEngineerModal(index: any): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = "Engineer";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item) {
        // Find the HOD
        let hodName = '';
        if (item.hod_id) {
          const hod = this.employee_list.find((e: any) => e.id === item.hod_id);
          hodName = hod ? hod.name : '';
        } else if (item.team_lead) {
          hodName = item.team_lead;
        }

        const engineerData = {
          id: null,
          emp_id: item.id,
          emp_name: item.name,
          // hod_name: hodName || item.hod_name || '',
          team_lead_id: this.selectedTeamLeadId,        // CHANGED
          team_lead: this.selectedTeamLeadName,
          manager_id: item.manager_id,
          emp_no: item.emp_no || item.code,
          is_new: false
        };

        if (index === '' || index === undefined || index >= this.assignedEngineers.length) {
          this.assignedEngineers.push(engineerData);
        } else {
          this.assignedEngineers[index] = engineerData;
        }

        this.addEngineerRow();
        this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
      }
      modalRef.close();
    });
  }

  loadInvoiceDetails(invoice: any, index: any = ''): void {
    console.log('Loading invoice details:', invoice);

    // Set invoice details in model
    this.model.invoice_id = invoice.id;
    this.model.invoice_no = invoice.invoice_no;
    this.model.sales_order_no = invoice.customer_order_no;

    // If you want to add invoice items to your items list
    if (invoice.items && invoice.items.length > 0) {
      // Clear existing items or add to existing ones
      if (index === '' || index === 0) {
        // Replace items if adding from start
        this.model.items = [];
      }

      invoice.items.forEach((item: any, i: number) => {
        const itemData = {
          id: item.id || null,
          item_id: item.item_id,
          item_no: item.item_no || item.code,
          item_code: item.item_code || item.code,
          description: item.item_name || item.name,
          uom_code: item.uom_code,
          so_qty: item.quantity || 0,
          invoice_qty: item.invoice_quantity || item.quantity || 0,
          remarks: item.remarks || '',
          is_deleted: false
        };

        if (index === '' || index === 0) {
          this.model.items.push(itemData);
        } else {
          // Insert at specific index
          const insertIndex = typeof index === 'number' ? index + i : this.model.items.length;
          this.model.items.splice(insertIndex, 0, itemData);
        }
      });

      // Add empty row at the end
      this.addEmptyRow();
    }
  }

  // private openSalesInvoice(index: any): void {
  //   const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
  //   const modalRef = this.mService.open(FindInvoiceComponent, modalOptions);
  //   modalRef.componentInstance.modalRef = modalRef;
  //   modalRef.componentInstance.customer_id = this.model.customer_id; // Pass customer_id if needed
  //   modalRef.componentInstance.method = 'InstallReq';
  //   // modalRef.componentInstance.customer_id = this.model.customer_id;
  //   modalRef.componentInstance.selectedWarehouse.subscribe((selectedIds: any) => {
  //     // this.getFindItemData(item, 'invoice')
  //       const ids = Array.isArray(selectedIds) ? selectedIds : [selectedIds];
  //   this.getFindItemDataMultiple(ids, 'invoice');
  //   modalRef.close();
  //   });
  //   // modalRef.close();

  //   // });

  // }

  get warrantyFieldsDisabled(): boolean {
    return this.is_disabled || this.restrictEditToWarranty;
  }

  get VisitFieldsDisabled(): boolean {
    return this.is_disabled || this.restrictEditToNoofVisist;
  }

  private openSalesInvoice(index: any): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FindInvoiceComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.customer_id = this.model.customer_id;
    modalRef.componentInstance.method = 'InstallReq';

    modalRef.componentInstance.selectedWarehouse.subscribe((selectedData: any) => {
      console.log('Received selected data from modal:', selectedData);

      let ids: number[] = [];

      // Handle different possible data formats
      if (Array.isArray(selectedData)) {
        // Check if it's an array of objects or array of numbers
        if (selectedData.length > 0 && typeof selectedData[0] === 'object' && selectedData[0].id) {
          // It's an array of objects - extract IDs
          ids = selectedData.map(item => item.id);
        } else if (selectedData.length > 0 && typeof selectedData[0] === 'number') {
          // It's already an array of numbers
          ids = selectedData;
        } else {
          // Try to extract IDs from objects
          ids = selectedData.map(item => typeof item === 'object' ? item.id : item);
        }
      } else if (typeof selectedData === 'object' && selectedData.id) {
        // Single object with id
        ids = [selectedData.id];
      } else if (typeof selectedData === 'number') {
        // Single number
        ids = [selectedData];
      }

      // Filter out any null/undefined/NaN values
      ids = ids.filter(id => id !== null && id !== undefined && !isNaN(id));

      console.log('Extracted IDs for API call:', ids);

      if (ids.length > 0) {
        this.getFindItemDataMultiple(ids, 'invoice');
      } else {
        this.toastr.warning('No valid invoice IDs selected', 'Warning');
      }

      modalRef.close();
    });
  }
  // ==================== MODAL METHODS ====================
  openAddModal(type: string, index: any = ''): void {
     if (!this.canEdit) return; 
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    switch (type) {
      case "customer":
        this.openCustomerModal(modalRef, modalOptions);
        break;
      case "sales_order":
        this.openSalesOrderModal(modalRef, modalOptions);
        break;
      case "items":
        this.openItemsModal(modalRef, modalOptions, index);
        break;
      case "sales_employee":
        this.openSalesEmployeeModal(modalRef, modalOptions);
        break;
      case "prepared_by":
        this.openRequestedByModal(modalRef, modalOptions);
        break;
      case "engineer":
        this.openEngineerModal(index);
        break;
      case "invoice":
        this.openSalesInvoice(index);
        break;
      case "team_lead":
        this.openTeam_LeadModal(index);
        break;

    }
  }

  private openCustomerModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = "Customer";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadCustomerDetails(item);
      modalRef.close();
    });
  }

  // private openSalesOrderModal(modalRef: any, modalOptions: NgbModalOptions) {
  //   modalRef = this.mService.open(FindSalesOrderComponent, modalOptions);
  //   modalRef.componentInstance.item_id = this.model.customer_id;
  //   modalRef.componentInstance.modalRef = modalRef;
  //    modalRef.componentInstance.method = "WorkOrder";
  //    modalRef.componentInstance.selection_type = "Single";
  //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
  //     console.log("select SO", item);

  //     this.loadSalesOrderDetails(item);
  //     modalRef.close();
  //   });
  // }

  getSalesOrderDisplay(): string {
    if (this.model.sales_order && this.model.sales_order.order_no) {
      return this.model.sales_order.order_no;
    } else if (this.model.sales_order_no) {
      return this.model.sales_order_no;
    }
    return '';
  }


  isSalesOrderEnabled(): boolean {

    return !!this.model.customer_id;
  }


  private openSalesOrderModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindSalesOrderComponent, modalOptions);

    modalRef.componentInstance.customer_id = this.model.customer_id;
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_id = this.model.customer_id;
    modalRef.componentInstance.method = "WorkOrder";
    modalRef.componentInstance.selection_type = "Single";

    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {


      if (item.customer_id && this.model.customer_id && item.customer_id !== this.model.customer_id) {
        console.warn("Selected Sales Order doesn't belong to current customer");

      }


      this.fetchSalesOrderById(item.id);
      modalRef.close();
    });
  }


  private fetchSalesOrderById(salesOrderId: number) {
    if (!salesOrderId) {
      console.error('Invalid sales order ID');
      return;
    }

    this.loading = true;

    this.apiService.get(`salesorder/${salesOrderId}`)
      .subscribe({
        next: (response) => {
          console.log("Full sales order details:", response.data);

          // Pass the entire response.data to loadSalesOrderDetails
          this.loadSalesOrderDetails(response.data);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error fetching sales order details:', error);
          this.loading = false;
          this.toastr.error('Failed to load sales order details', 'Error');
        }
      });
  }

  loadSalesOrderDetails(salesOrderData: any) {
    console.log("Loading sales order details", salesOrderData);


    this.model.sales_order_id = salesOrderData.id;
    this.model.sales_order_no = salesOrderData.order_no;


    this.model.items = [];


    if (salesOrderData.items && salesOrderData.items.length > 0) {
      this.model.items = salesOrderData.items.map(item => ({
        id: item.id,
        item_id: item.item_id,
        item_no: item.item_no,
        item_code: item.item_code,
        description: item.item_name,
        uom_code: item.uom_code,
        so_qty: item.quantity,
        remarks: "",
        invoice_qty: 0,
        is_deleted: false
      }));

      console.log("Set items from sales order:", this.model.items);
    }

    this.addEmptyRow();
  }

  addEmptyRow() {
    const emptyItem = {
      id: null,
      item_id: null,
      item_no: '',
      item_code: '',
      description: '',
      uom_code: '',
      so_qty: 0,
      invoice_qty: 0,
      remarks: "",
      is_deleted: false
    };

    this.model.items.push(emptyItem);
    console.log("Added empty row, total items:", this.model.items.length);
  }



  // private openSalesOrderModal(modalRef: any, modalOptions: NgbModalOptions) {
  //   modalRef = this.mService.open(FindSalesOrderComponent, modalOptions);

  //   modalRef.componentInstance.customer_id = this.model.customer_id;
  //   modalRef.componentInstance.modalRef = modalRef;

  //   modalRef.componentInstance.item_id = this.model.customer_id;

  //   modalRef.componentInstance.method = "WorkOrder";
  //   modalRef.componentInstance.selection_type = "Single";

  //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
  //     console.log("Selected SO", item);

  //     if (item.customer_id && this.model.customer_id && item.customer_id !== this.model.customer_id) {
  //       console.warn("Selected Sales Order doesn't belong to current customer");

  //     }

  //     this.loadSalesOrderDetails(item);
  //     modalRef.close();
  //   });
  // }

  private openItemsModal(modalRef: any, modalOptions: NgbModalOptions, index: any) {
    modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = "multipleSelect";
    modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
      this.handleSelectedItems(selectedItems, index);
      modalRef.close();
    });
  }

  private openSalesEmployeeModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadSalesEmployeeDetails(item);
      modalRef.close();
    });
  }

  private openRequestedByModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadRequestedByDetails(item);
      modalRef.close();
    });
  }

  private handleSelectedItems(selectedItems: any[], index: any) {
    if (!selectedItems || selectedItems.length === 0) return;

    let targetIndex = index;
    if (index === '' || index === undefined) {
      const emptyRowIndex = this.model.items.findIndex(item => !item.item_id || item.item_id === '');
      targetIndex = emptyRowIndex !== -1 ? emptyRowIndex : this.model.items.length;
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

  private populateItemData(targetItem: any, sourceItem: any) {
    targetItem.item_id = sourceItem.id;
    targetItem.item_no = sourceItem.item_no || sourceItem.code;
    targetItem.model = sourceItem.model || '';
    targetItem.item_code = sourceItem.item_code || sourceItem.code;
    targetItem.description = sourceItem.name;
    targetItem.uom_code = sourceItem.uom_name || sourceItem.uom_code;
    if (sourceItem.so_qty !== undefined) targetItem.so_qty = sourceItem.so_qty;
    if (sourceItem.invoice_qty !== undefined) targetItem.invoice_qty = sourceItem.invoice_qty;
  }

  // ==================== FORM SUBMISSION METHODS ====================
  saveFormsubmit(f: NgForm) {
    if (this.viewMode) return;
    if (!this.validateForm()) return;

    const itemId = this.model.id;
    itemId ? this.updateItem(this.model) : this.saveItem(this.model);
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  private validateForm(): boolean {
    const hasItems = this.model.items.some((item: any) => item.item_id && item.item_id !== '');
    if (!hasItems) {
      this.alertService.showAlert("Warning!", "Item should not be left empty.", "warning");
      return false;
    }

    if (!this.model.customer_id) {
      this.alertService.showAlert("Warning!", "Customer is required.", "warning");
      return false;
    }
    if (!this.model.required_installation_date) {
      this.alertService.showAlert("Warning!", "Required Installation Date is required.", "warning");
      return false;
    }
    if (this.model.motor_warranty === null || this.model.motor_warranty === undefined || this.model.motor_warranty === '') {
      this.alertService.showAlert("Warning!", "Motor Warranty is required.", "warning");
      return false;
    }
    if (this.model.other_parts_warranty === null || this.model.other_parts_warranty === undefined || this.model.other_parts_warranty === '') {
      this.alertService.showAlert("Warning!", "Other Parts Warranty is required.", "warning");
      return false;
    }
    if (this.model.consumable_warranty === null || this.model.consumable_warranty === undefined || this.model.consumable_warranty === '') {
      this.alertService.showAlert("Warning!", "Consumable Warranty is required.", "warning");
      return false;
    }
    const siteReady = this.model.site_ready_for_install;
    if (siteReady === null || siteReady === undefined || siteReady === '') {
      this.alertService.showAlert("Warning!", "Select Is Site Ready for Installation/Not.", "warning");
      return false;
    }
    const hasEngineer = this.assignedEngineers.some((eng: any) => eng.emp_id);
    if (!hasEngineer) {
      this.alertService.showAlert("Warning!", "At least one Engineer must be assigned.", "warning");
      return false;
    }
    const engineerWithoutTeamLead = this.assignedEngineers.some(
      (eng: any) => eng.emp_id && !eng.team_lead_id
    );
    if (engineerWithoutTeamLead) {
      this.alertService.showAlert("Warning!", "Team Lead is required when an Engineer is assigned.", "warning");
      return false;
    }
    // If Site Ready for Install is "Yes", at least one attachment is required
    // if (String(this.model.site_ready_for_install) === '1') {
    //   const hasAttachment = this.model.attachments_list && this.model.attachments_list.length > 0;
    //   if (!hasAttachment) {
    //     this.alertService.showAlert("Warning!", "Attachment is required when Site Ready for Install is Yes.", "warning");
    //     return false;
    //   }
    // }

    return true;
  }

  private saveItem(model: any) {
    this.loadingService.show();
    const payload = {
      ...model,
      restrictedupdate: this.restrictedupdate,
      restrictedupdateforvisits: this.restrictedupdateforvisits   // 👈 send the flag
    };
    this.apiService.post('install-req/add', payload).subscribe({
      next: (data) => this.handleSaveResponse(data),
      error: () => this.handleSaveError()
    });
  }

  private updateItem(model: any) {
    this.loadingService.show();
    const updateData = { ...model, items_to_delete: this.itemsToDelete, engineers_to_delete: this.engineersToDelete, restrictedupdate: this.restrictedupdate,restrictedupdateforvisits: this.restrictedupdateforvisits };

    this.apiService.post('install-req/update/' + model.id, updateData).subscribe({
      next: (data) => this.handleUpdateResponse(data),
      error: (error) => this.handleUpdateError(error)
    });
  }

  private handleSaveResponse(data: any) {
    if (data.status === "success") {
      this.toastr.success(data.message, 'Success');
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  private handleSaveError() {
    this.loadingService.hide();
    this.toastr.error('Error saving installation request', 'Error');
  }

  private handleUpdateResponse(data: any) {
    if (data.status === "success") {
      this.model.items = this.model.items.filter(item => !item.is_deleted || !this.itemsToDelete.includes(item.id));
      this.itemsToDelete = [];
      this.toastr.success(data.message, 'Success');
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  private handleUpdateError(error: any) {
    console.error('Error updating installation request:', error);
    this.loadingService.hide();
  }

  deleteItem(item: any, index: number): void {
     if (!this.canEdit) return;
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {

      this.model.items.splice(index, 1);

      this.model.items = [...this.model.items];

    } else {
      this.apiService.get('approvalstage/deleteItem/' + item_id)
        .subscribe(
          data => {
            if (data.status == 'success') {
              this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
              this.model.items.splice(index, 1);
              this.model.items = [...this.model.items];
            }
            else {
              this.alertService.showAlert('Warning!', data.message, 'error');
            }
          },
          error => {
            // Handle error scenario
            console.error('Error deleting item:', error);
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
          }
        );
    }

  }

  // ==================== UTILITY METHODS ====================
  formatNumber(value: any): string {
    return value !== null && value !== undefined ? parseFloat(value).toFixed(3) : '';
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
    if (this.viewMode) return;  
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

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "install-req", this.model.id, () => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "install-req", this.model.id, () => { });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("install_req", this.model.id, "service");
        break;
    }
  }

  // ==================== KEYBOARD & EVENT HANDLERS ====================
  onEnterKeyPressed(event: Event) {
     if (this.viewMode) return;
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'install-req');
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
    this.title = "View Installation Request";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'install-req');
  }

  addNewRecord() {
    this.title = "Add Installation Request";
    this.iconButtonService.addNewRecord('install-req', this, this.model.id);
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
    this.iconButtonService.firstRecord('install-req', this.model.id);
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
    // this.iconButtonService.excelRecordInstallReq(this.model, 'install-req');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'install_req');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    if (this.modalRef) { this.modalRef.close(); return; }
    this.tabService.back('service/install-req', this.tabId);
  }

  removeTeamLead(index: number): void {
    const teamLead = this.assignedTeam_Lead[index];

    if (teamLead.id) {
      this.apiService.get('install-complete/deleteTeamLead/' + teamLead.id).subscribe({
        next: (data: any) => {
          if (data.status === 'success') {
            this.alertService.showAlert('Deleted!', 'Team Lead has been deleted.', 'success');
            this.assignedTeam_Lead.splice(index, 1);
            this.assignedTeam_Lead = [...this.assignedTeam_Lead];
            this.model.assigned_team_lead = this.assignedTeam_Lead.filter(t => t.emp_id);
          } else {
            this.alertService.showAlert('Warning!', data.message || 'Failed to delete team lead.', 'error');
          }
        },
        error: (error) => {
          console.error('Error deleting team lead:', error);
          this.assignedTeam_Lead.splice(index, 1);
          this.assignedTeam_Lead = [...this.assignedTeam_Lead];
          this.model.assigned_team_lead = this.assignedTeam_Lead.filter(t => t.emp_id);
        }
      });
    } else {
      this.assignedTeam_Lead.splice(index, 1);
      this.assignedTeam_Lead = [...this.assignedTeam_Lead];
      this.model.assigned_team_lead = this.assignedTeam_Lead.filter(t => t.emp_id);
    }
  }

  //   private openTeam_LeadModal(index: any): void {
  //   const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
  //   const modalRef = this.mService.open(FindempComponent, modalOptions);
  //   modalRef.componentInstance.modalRef = modalRef;
  //   modalRef.componentInstance.method = "Team_lead";
  //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
  //     if (item) {
  //       const targetIndex = (index === '' || index === undefined || index >= this.assignedEngineers.length)
  //         ? this.assignedEngineers.length - 1  // fall back to the last (empty) row
  //         : index;

  //       if (targetIndex >= 0 && this.assignedEngineers[targetIndex]) {
  //         this.assignedEngineers[targetIndex] = {
  //           ...this.assignedEngineers[targetIndex],
  //           team_lead_id: item.id,
  //           team_lead: item.name
  //         };
  //       } else {
  //         // no engineer row exists yet — create one with just the team lead set
  //         this.assignedEngineers.push({
  //           id: null,
  //           emp_id: null,
  //           emp_name: '',
  //           team_lead_id: item.id,
  //           team_lead: item.name,
  //           manager_id: null,
  //           emp_no: '',
  //           is_new: true
  //         });
  //       }

  //       this.addEngineerRow();
  //       this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id || e.team_lead_id);
  //     }
  //     modalRef.close();
  //   });
  // }
  private openTeam_LeadModal(index: any): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = "Team_lead";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item) {
        // Store the selection globally so it applies to every row, present and future
        this.selectedTeamLeadId = item.id;
        this.selectedTeamLeadName = item.name;

        // Apply to ALL existing rows (not just the clicked one)
        this.assignedEngineers = this.assignedEngineers.map(eng => ({
          ...eng,
          team_lead_id: item.id,
          team_lead: item.name
        }));

        // Make sure there's still a trailing empty row (it will also carry the new team lead)
        this.addEngineerRow();

        this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id || e.team_lead_id);
      }
      modalRef.close();
    });
  }
}