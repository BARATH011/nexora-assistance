import { AfterViewInit, ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BusinesspartnerComponent } from '../businesspartner.component';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { AddbranchComponent } from '../../branch/addbranch/addbranch.component';
import { ModalContentService } from 'src/app/_services/modal-content.service';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { AddcontactComponent } from '../../bp-contactperson/addcontact/addcontact.component';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { TabService } from 'src/app/_services/tab.service';
import { FindempComponent } from '../../employees/findemp/findemp.component';
import { FindcaComponent } from '../../accounts/findca/findca.component';
import { AlertService } from 'src/app/_services/alert.service';
import { AddBpGroupComponent } from '../../bp-group/add-bp-group/add-bp-group.component';
import { FindJournalentryComponent } from 'src/app/finance/journal-entry/find-journalentry/find-journalentry.component';
import { UsersService } from 'src/app/_services/users.service';
import { ReconciliationHandoffService } from 'src/app/_services/reconciliation-handoff.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddReconciliationComponent } from 'src/app/finance/internal-reconciliation/add-reconciliation/add-reconciliation.component';
import * as XLSX from 'xlsx';
import { AddinvoiceComponent } from 'src/app/sales/ar-invoice/addinvoice/addinvoice.component';
import { AddOutgoingComponent } from 'src/app/banking/outgoing-payments/add-outgoing/add-outgoing.component';
import { AddIncomingComponent } from 'src/app/banking/incoming-payments/add-incoming/add-incoming.component';
import { AddorderComponent as AddSalesOrderComponent } from 'src/app/sales/orders/addorder/addorder.component';
import { AddorderComponent as AddPurchaseOrderComponent } from 'src/app/purchase/orders/addorder/addorder.component';
@Component({
  selector: 'app-addpartner',

  templateUrl: './addpartner.component.html',
  styleUrl: './addpartner.component.scss'
})
export class AddpartnerComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild(AddbranchComponent) addBranchComponent: AddbranchComponent;
  //title: any = "Add Business Partner";
  model: any = {
    id: '',
    salutation: '',
    currency_id: 0,
    accounts_downpayment_id: '',
    accounts_downpayment_no: '',
    accounts_downpayment_name: '',
    branch_showroom_id: '',
    branch_showroom_name: '',
    accounts_receivable_id: '',
    accounts_receivable_no: '',
    accounts_receivable_name: '',
    billing_addresses: [],
    shipping_addresses: [],
    contactPersons: [],
    is_active: 1,
    tax_applicable: 'Yes',
    attachments_list: [],
    ordering_no: ''
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() modelType: any = 'Card';
  @ViewChild('f') ngForm: NgForm;
  // @Input() itemId: any = { id: "",  contactPersons: [],
  //   is_active:1,
  //   attachments_list:[] };

  //@Input('itemId') itemId:any;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //@Output() saveItem = new EventEmitter<any>();
  //@Output() updateItem = new EventEmitter<any>();
  shippingtype_list: any;
  contactPersonList: any = [];
  billaddressList: any = [];
  shipaddressList: any = [];
  department_list: any = [];
  logged_in_department: any = null;
  logged_in_department_name: string = '';
  is_bpo_user: boolean = false;
  all_state_list: any[] = [];
  state_list: any[] = [];
  city_list: any[] = [];
  bpHistoryList: any[] = [];
  filteredHistoryList: any[] = [];
  filteredVendorHistoryList: any[] = [];
  historyLoading: boolean = false;
  historyLoaded: boolean = false;
  activeNavId: number = 1;
  historyFromDate: string = '';
  historyToDate: string = '';
  historyDocType: string = '';
  historyDocTypes: string[] = [
    'Sales Invoice',
    'Purchase Invoice',
    'Sales Credit Memo',
    'Sales Return',
    'Purchase Credit Memo',
    'Purchase Return',
    'Sales Advance Payment',
    'Purchase Advance Payment',
    'Incoming Payment',
    'Outgoing Payment',
    'Journal Entry',
    'Internal Reconciliation',
    'BP Opening Balance'
  ];

  // Doc types that only make sense for a Customer BP
  private customerOnlyDocTypes: string[] = [
    'Sales Invoice',
    'Sales Credit Memo',
    'Sales Return',
    'Sales Advance Payment'
  ];

  // Doc types that only make sense for a Supplier BP
  private supplierOnlyDocTypes: string[] = [
    'Purchase Invoice',
    'Purchase Credit Memo',
    'Purchase Return',
    'Purchase Advance Payment'
  ];

  // Filtered list the template should bind to instead of historyDocTypes directly
  get filteredHistoryDocTypes(): string[] {
    if (this.model.partner_type === 'Customer') {
      return this.historyDocTypes.filter(t => !this.supplierOnlyDocTypes.includes(t));
    }
    if (this.model.partner_type === 'Supplier') {
      return this.historyDocTypes.filter(t => !this.customerOnlyDocTypes.includes(t));
    }
    return this.historyDocTypes;
  }

  // --- Pagination state (History tab) ---
  historyPage: number = 1;
  historyPageSize: number = 25;
  historyPageSizeOptions: number[] = [10, 25, 50, 100];

  // --- Pagination state (Vendor History tab) ---
  vendorHistoryPage: number = 1;
  vendorHistoryPageSize: number = 25;
  vendorHistoryPageSizeOptions: number[] = [10, 25, 50, 100];

  filteredSalesOrderHistoryList: any[] = [];

  // --- Pagination state (Sales Order History tab) ---
  salesOrderHistoryPage: number = 1;
  salesOrderHistoryPageSize: number = 25;
  salesOrderHistoryPageSizeOptions: number[] = [10, 25, 50, 100];

  propertyList: any[] = [
    { id: 1, name: "Item property 1" },
    { id: 2, name: "Item property 2" },
    { id: 3, name: "Item property 3" },
    { id: 4, name: "Item property 4" },
    { id: 5, name: "Item property 5" }
  ];
  currency_list: any;
  group_list: any;
  bp_type_list: any;
  payment_term_list: any;
  price_list: any;
  dunning_term_list: any;
  cc_type_list: any;
  effective_discount_group_list: any;
  effective_price_list: any;
  priority_list: any;
  isModalOpen: boolean;
  modalContent: string;
  modalRef1: any;
  branch_list: any;
  modl: any;
  industry_list: any;
  country_list: any = [];
  bank_list: any;
  payment_block_list: any;
  allocation_code_list: any;
  partner_type_list: any = [
    { id: 'Customer', name: 'Customer' },
    { id: 'Supplier', name: 'Supplier' },
    //{ id: 'Vendor', name: 'Vendor' }
  ];
  types = "businesspartner";
  editMode = false;
  btnName: string;
  contactPersons: any = [];
  id: any;
  selectedLevel1Id: number = null;

  level1Groups: any[] = [];
  level2Groups: any[] = [];
  level3Groups: any[] = [];
  level4Groups: any[] = [];
  level5Groups: any[] = [];

  group_id: number | null = null;
  selected_level2_id: number | null = null;
  selected_level3_id: number | null = null;
  selected_level4_id: number | null = null;
  selected_level5_id: number | null = null;

  allGroups: any[] = [];

  iconButtonConfig = [
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];

  items = [
    { id: 1, name: 'Active', isChecked: false },
    { id: 0, name: 'In-Active', isChecked: false },
    // { id: 2, name: 'Advanced', isChecked: false },
  ];
  document_type_list: any;
  //  private menuId = 18;
  isCodeDisable: boolean = false;
  manual_flg: boolean = false;
  searchIconActive: boolean;
  branchshowroom_list: any;
  isBPODepartment: any;
  allowedVendorHistoryUserIds: number[] = [1, 21];
  allowedAccountEditUserIds: number[] = [1, 21];
  isAccountsReceivableInitiallyFilled: boolean = false;
  isAccountsDownpaymentInitiallyFilled: boolean = false;
  currentUserId: any = null;
  private destroy$ = new Subject<void>();
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: BusinesspartnerComponent,
    private modalContentService: ModalContentService,
    private http: HttpClient,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private tabService: TabService,
    private alertService: AlertService,
    private userService: UsersService,
    private cdr: ChangeDetectorRef,
    private reconciliationHandoff: ReconciliationHandoffService,
    private bpViewHandoff: BpViewHandoffService
  ) { }

  ngOnInit() {
    //this.getMeuData(this.menuId);
    if (!this.itemId) {
      this.route.params.subscribe(params => {
        this.itemId = params['id'] || '';

      });
    }

    const handoff = this.bpViewHandoff.consume();
    if (handoff && handoff.openTab === 'history') {
      this.activeNavId = 10;
    }
    this.currentUserId = this.userService.getLoggedInUserId();
    console.log("BP menuID", this.itemId, this.menuId);

    console.log("BP Type", this.model.partner_type, this.partner_type_list);


    // this.setupMode(this.itemId);
    this.getDropdownData();
    this.getCommonDropdownData();

    // Catch tab-reuse: reload when this same-route tab is reopened for a different customer
    this.tabService.addTabObservable
      .pipe(takeUntil(this.destroy$))
      .subscribe(tab => {
        if (tab.key === 'masters/businesspartner/edit' && tab.item_id && tab.item_id !== this.itemId) {
          this.itemId = tab.item_id;
          this.historyLoaded = false;
          this.bpHistoryList = [];
          this.filteredHistoryList = [];
          this.filteredSalesOrderHistoryList = [];
          const handoffOnReuse = this.bpViewHandoff.consume();
          this.activeNavId = (handoffOnReuse && handoffOnReuse.openTab === 'history') ? 10 : 1;
          this.setupMode(this.itemId);
        }
      });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] && !changes['itemId'].firstChange) {
      console.log('BP tab reused for a different itemId:', this.itemId);

      // Reset history state so the new customer's history reloads instead of showing stale data
      this.historyLoaded = false;
      this.bpHistoryList = [];
      this.filteredHistoryList = [];

      const handoff = this.bpViewHandoff.consume();
      this.activeNavId = (handoff && handoff.openTab === 'history') ? 10 : 1;

      if (this.itemId) {
        this.setupMode(this.itemId);
      }
    }
  }

  setupMode(id: any) {
    if (!id) {
      this.title = "Add Business Partner";
      this.btnName = "Save";
      this.editMode = false;
      this.isCodeDisable = false;
      this.isAccountsReceivableInitiallyFilled = false;
      this.isAccountsDownpaymentInitiallyFilled = false;
      this.model.contactPersons = [];
      this.model.billing_addresses = [];
      this.model.shipping_addresses = [];

      const restrictedDepartments = ['BPO', 'Sales', 'Commercial Sales', 'Showroom Sales', 'Customer Care'];
      if (restrictedDepartments.includes(this.logged_in_department_name)) {
        this.model.partner_type = "Customer";
        this.model.code1 = "Customer";
        this.manual_flg = true;
        setTimeout(() => this.autoAssignCustomerGroup(), 200);
        this.model.currency_id = 9;


        this.apiService.post('businesspartner/getNextItem', {
          code_type: "Customer",
          menu_id: this.menuId
        }).subscribe(
          data => {
            this.model.code = data.data;
          }
        );
      }

    } else {
      this.title = "Edit Business Partner";
      this.btnName = "Update";
      this.isCodeDisable = true;
      this.editMode = true;
      this.getItemData(id);
      setTimeout(() => {
        this.selectCountry(this.model.country_id, 'edit');
      }, 2000);
    }
    // this.getDropdownData();
  }
  autoAssignCustomerGroup() {
    console.log('Auto-assigning group, level1Groups:', this.level1Groups);


    const sundryDebtors = this.level1Groups.find(g => g.id === 1);

    if (sundryDebtors) {
      this.selectedLevel1Id = 1;
      this.group_id = 1;
      this.model.group_id = 1;
      console.log('Group set to Sundry Debtors');
    } else {
      console.log('Sundry Debtors not found, retrying...');
      setTimeout(() => this.autoAssignCustomerGroup(), 100);
    }
  }

  shouldShowPaymentTermsTab(): boolean {

    return !this.shouldHideFinancialTabs() && this.model.partner_type === 'Supplier';
  }
  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }


  ngAfterViewInit(): void {

    console.log("branchId:", this.itemId);


  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  onCheckboxChange(selectedItem: any): void {
    this.model.is_active = selectedItem.id; // Update model with selected item's ID
    alert(selectedItem.id)
  }

  getItemData(item_id) {
    this.apiService.get('businesspartner/' + item_id)
      .subscribe(
        data => {
          if (data.status === 'success') {
            this.model = data.data;
            this.isAccountsReceivableInitiallyFilled = !!(
              data.data?.accounts_receivable_id ||
              (data.data?.accounts_receivable_no && String(data.data.accounts_receivable_no).trim() !== '')
            );
            this.isAccountsDownpaymentInitiallyFilled = !!(
              data.data?.accounts_downpayment_id ||
              (data.data?.accounts_downpayment_no && String(data.data.accounts_downpayment_no).trim() !== '')
            );


            this.selectedLevel1Id = data.data.selected_level1_id !== null && data.data.selected_level1_id !== undefined
              ? data.data.selected_level1_id
              : data.data.group_id;
            this.selected_level2_id = data.data.selected_level2_id;
            this.selected_level3_id = data.data.selected_level3_id;
            this.selected_level4_id = data.data.selected_level4_id;
            this.selected_level5_id = data.data.selected_level5_id;

            console.log('Level values set:', {
              level1: this.selectedLevel1Id,
              level2: this.selected_level2_id,
              level3: this.selected_level3_id,
              level4: this.selected_level4_id,
              level5: this.selected_level5_id
            });

            if (this.activeNavId === 10 && !this.historyLoaded) {
              this.getBpHistory();
            }
          }
        }
      );
  }

  getMeuData(menu_id) {
    this.apiService.get('documentnumbering/getByDocumentId/' + menu_id)
      .subscribe(
        data => {
          this.document_type_list = data.data;
        }
      );
  }


  getNextItem(code_type: string) {
    if (code_type == "Manual") {
      this.model.code = '';
      this.model.partner_type = "";
      this.model.group_id = null;
      this.manual_flg = false;

      this.clearGroupSelections();

      this.model.currency_id = 9;
    }
    else {
      this.manual_flg = true;
      this.model.partner_type = code_type;

      if (code_type == "Customer") {

        const groupId = 1;
        this.setGroupFromAutoSelect(groupId, "Sundry Debtors");
      }
      else if (code_type == "Supplier") {

        const groupId = 2;
        this.setGroupFromAutoSelect(groupId, "Sundry Creditors");
      }
      this.model.currency_id = 9;
      this.apiService.post('businesspartner/getNextItem', { code_type, menu_id: this.menuId })
        .subscribe(
          data => {
            this.model.code = data.data;
          }
        );
    }
  }


  setGroupFromAutoSelect(groupId: number, groupName: string) {
    console.log(`Setting group to: ${groupName} (ID: ${groupId})`);

    // Find the selected group from allGroups
    const selectedGroup = this.allGroups?.find(g => g.id === groupId);

    if (selectedGroup) {
      // Set Level 1 group
      this.selectedLevel1Id = groupId;
      this.group_id = groupId;
      this.model.group_id = groupId;

      // Clear lower level selections
      this.selected_level2_id = null;
      this.selected_level3_id = null;
      this.selected_level4_id = null;
      this.selected_level5_id = null;

      // Clear lower level groups
      this.level2Groups = [];
      this.level3Groups = [];
      this.level4Groups = [];
      this.level5Groups = [];

      // If the selected group has children, load them
      if (selectedGroup.level === 1) {
        this.level2Groups = this.allGroups.filter(g =>
          g.parent_id === groupId && g.level === 2
        );
        console.log('Level 2 groups loaded:', this.level2Groups);
      }

      console.log(`Group successfully set to: ${groupName} (ID: ${groupId})`);
    } else {
      console.error(`Group with ID ${groupId} not found in allGroups`);
      console.log('Available groups:', this.allGroups);
    }
  }

  getGroupIdByName(groupName: string): number {
    const foundGroup = this.group_list.find(group =>
      group.name.toLowerCase().includes(groupName.toLowerCase())
    );
    return foundGroup ? foundGroup.id : null;
  }


  getDropdownData() {
    this.apiService.get('businesspartner/getDropdownData')
      .subscribe(
        data => {
          if (data.status === 'success') {
            var dataList = data.data;
            this.shippingtype_list = dataList?.shippingtype_list;
            this.currency_list = dataList?.currency_list;
            this.group_list = dataList?.bp_group_list || [];

            this.allGroups = this.group_list.map(group => ({
              id: group.id,
              name: group.name,
              level: group.level,
              parent_id: group.parent_id
            }));

            console.log('All Groups loaded:', this.allGroups);

            // Filter Level 1 groups
            this.level1Groups = this.allGroups.filter(group => group.level === 1);

            this.bp_type_list = dataList?.bp_type_list;
            this.payment_term_list = dataList?.payment_term_list;
            this.price_list = dataList?.price_list;
            this.dunning_term_list = dataList?.dunning_term_list;
            this.cc_type_list = dataList?.cc_type_list;
            this.effective_discount_group_list = dataList?.effective_discount_group_list;
            this.effective_price_list = dataList?.effective_price_list;
            this.priority_list = dataList?.priority_list;
            this.branch_list = dataList?.branch_list;
            this.industry_list = dataList?.industry_list;
            this.country_list = dataList?.country_list;
            this.payment_block_list = dataList?.payment_block_list;
            this.allocation_code_list = dataList?.allocation_code_list;
            this.department_list = dataList?.department_list || [];
            this.all_state_list = dataList?.state_list || [];
            this.city_list = dataList?.city_list || [];

            this.setLoggedInUserDepartment();

            this.setupMode(this.itemId);
            // Handle edit mode - use the level values directly
            if (this.editMode) {
              console.log('Edit mode - setting up dropdowns based on level values');

              // Load Level 2 groups if Level 1 is selected
              if (this.selectedLevel1Id) {
                this.level2Groups = this.allGroups.filter(g =>
                  g.parent_id === this.selectedLevel1Id && g.level === 2
                );
              }

              // Load Level 3 groups if Level 2 is selected
              if (this.selected_level2_id) {
                this.level3Groups = this.allGroups.filter(g =>
                  g.parent_id === this.selected_level2_id && g.level === 3
                );
              }

              // Load Level 4 groups if Level 3 is selected
              if (this.selected_level3_id) {
                this.level4Groups = this.allGroups.filter(g =>
                  g.parent_id === this.selected_level3_id && g.level === 4
                );
              }

              // Load Level 5 groups if Level 4 is selected
              if (this.selected_level4_id) {
                this.level5Groups = this.allGroups.filter(g =>
                  g.parent_id === this.selected_level4_id && g.level === 5
                );
              }

              console.log('Dropdowns loaded:', {
                level2: this.level2Groups,
                level3: this.level3Groups,
                level4: this.level4Groups,
                level5: this.level5Groups
              });

            } else {
              console.log('Add mode - resetting selections');
              this.selectedLevel1Id = null;
              this.group_id = null;
              this.selected_level2_id = null;
              this.selected_level3_id = null;
              this.selected_level4_id = null;
              this.selected_level5_id = null;
              this.level2Groups = [];
              this.level3Groups = [];
              this.level4Groups = [];
              this.level5Groups = [];
            }
          }
        },
        error => {
          console.error('Error loading dropdown data:', error);
        }
      );
  }

  setLoggedInUserDepartment() {
    const empDetails = this.userService.getEmpDetails();
    console.log("empDetails FULL OBJECT:", JSON.stringify(empDetails, null, 2));

    this.currentUserId = this.userService.getLoggedInUserId();
    console.log("currentUserId", this.currentUserId);

    if (empDetails && empDetails.department_id) {
      this.logged_in_department = this.department_list.find(
        dept => dept.id == empDetails.department_id
      );
      this.logged_in_department_name = this.logged_in_department?.name || '';
      this.isBPODepartment = empDetails.department_id === 1019;

      this.is_bpo_user = this.logged_in_department_name === 'BPO' ||
        this.logged_in_department_name === 'Sales' ||
        this.logged_in_department_name === 'Commercial Sales' ||
        this.logged_in_department_name === 'Showroom Sales' ||
        this.logged_in_department_name === 'Customer Care';
      console.log('Logged in department:', this.logged_in_department_name);
      console.log('Is BPO user:', this.is_bpo_user);
    }
  }


  shouldHideFinancialTabs(): boolean {
    return this.is_bpo_user;
  }

  shouldShowAccountingTab(): boolean {
    const deptName = (this.logged_in_department_name || '').trim().toLowerCase();
    if (deptName === 'service' || deptName === 'customer care') {
      return true;
    }
    return !this.shouldHideFinancialTabs();
  }

  canEditFilledAccounts(): boolean {
    const userId = Number(this.currentUserId ?? this.userService.getLoggedInUserId());
    return this.allowedAccountEditUserIds.includes(userId);
  }

  isAccountsReceivableLocked(): boolean {
    return this.editMode && this.isAccountsReceivableInitiallyFilled && !this.canEditFilledAccounts();
  }

  isAccountsDownpaymentLocked(): boolean {
    return this.editMode && this.isAccountsDownpaymentInitiallyFilled && !this.canEditFilledAccounts();
  }

  showLockedAccountAlert(fieldLabel: string = 'account field'): void {
    this.alertService.showAlert(
      'Access Restricted',
      `This ${fieldLabel} is already filled and cannot be modified. Please contact the Accounts Head of the department.`,
      'warning'
    );
  }

  canViewVendorHistoryTab(): boolean {
    return this.model.partner_type === 'Supplier' &&
      this.allowedVendorHistoryUserIds.includes(Number(this.currentUserId));
  }

  // isFieldRequired(): boolean {
  //   return !this.isBPODepartment;
  // }
  isInactive(): boolean {
    return String(this.model.is_active) === '0';
  }

  isFieldRequired(): boolean {
    return !this.isInactive() && !this.isBPODepartment && this.model.partner_type === 'Customer';
  }

  preSelectGroups(groupId: number) {
    console.log("Pre-selecting group:", groupId);

    if (!this.allGroups || this.allGroups.length === 0) {
      console.log('AllGroups not loaded yet');
      return;
    }

    const selectedGroup = this.allGroups.find(g => g.id === groupId);
    if (!selectedGroup) {
      console.log('Selected group not found');
      return;
    }

    console.log("Selected group:", selectedGroup);

    // Clear all selections first
    this.selectedLevel1Id = null;
    this.selected_level2_id = null;
    this.selected_level3_id = null;
    this.selected_level4_id = null;
    this.selected_level5_id = null;
    this.level2Groups = [];
    this.level3Groups = [];
    this.level4Groups = [];
    this.level5Groups = [];

    // Build the hierarchy from bottom up
    let currentGroup = selectedGroup;
    const hierarchy = [];

    while (currentGroup) {
      hierarchy.unshift(currentGroup);
      if (currentGroup.parent_id) {
        currentGroup = this.allGroups.find(g => g.id === currentGroup.parent_id);
      } else {
        currentGroup = null;
      }
    }

    console.log("Hierarchy:", hierarchy);

    // Set each level based on hierarchy
    hierarchy.forEach((group, index) => {
      const level = index + 1;
      if (level === 1) {
        this.selectedLevel1Id = group.id;
        console.log("Level 1 set to:", this.selectedLevel1Id);

        // Load Level 2 groups
        this.level2Groups = this.allGroups.filter(g =>
          g.parent_id === group.id && g.level === 2
        );
      } else if (level === 2) {
        this.selected_level2_id = group.id;
        console.log("Level 2 set to:", this.selected_level2_id);

        // Load Level 3 groups
        this.level3Groups = this.allGroups.filter(g =>
          g.parent_id === group.id && g.level === 3
        );
      } else if (level === 3) {
        this.selected_level3_id = group.id;
        console.log("Level 3 set to:", this.selected_level3_id);

        // Load Level 4 groups
        this.level4Groups = this.allGroups.filter(g =>
          g.parent_id === group.id && g.level === 4
        );
      } else if (level === 4) {
        this.selected_level4_id = group.id;
        console.log("Level 4 set to:", this.selected_level4_id);

        // Load Level 5 groups
        this.level5Groups = this.allGroups.filter(g =>
          g.parent_id === group.id && g.level === 5
        );
      } else if (level === 5) {
        this.selected_level5_id = group.id;
        console.log("Level 5 set to:", this.selected_level5_id);
      }
    });

    // For backward compatibility
    this.model.group_id = groupId;
  }

  // New method to load Level 2 groups
  loadLevel2Groups(level1Id: number) {
    this.level2Groups = this.allGroups.filter(group =>
      group.parent_id === level1Id && group.level === 2
    );

    // If there's a selected level 2 from hierarchy, set it
    const selectedGroup = this.allGroups.find(g => g.id === this.model.group_id);
    if (selectedGroup && selectedGroup.level === 2) {
      this.selected_level2_id = this.model.group_id;
      this.loadLevel3Groups(this.model.group_id);
    }
  }

  loadLevel3Groups(level2Id: number) {
    this.level3Groups = this.allGroups.filter(group =>
      group.parent_id === level2Id && group.level === 3
    );

    const selectedGroup = this.allGroups.find(g => g.id === this.model.group_id);
    if (selectedGroup && selectedGroup.level === 3) {
      this.selected_level3_id = this.model.group_id;
      this.loadLevel4Groups(this.model.group_id);
    }
  }

  loadLevel4Groups(level3Id: number) {
    this.level4Groups = this.allGroups.filter(group =>
      group.parent_id === level3Id && group.level === 4
    );

    const selectedGroup = this.allGroups.find(g => g.id === this.model.group_id);
    if (selectedGroup && selectedGroup.level === 4) {
      this.selected_level4_id = this.model.group_id;
      this.loadLevel5Groups(this.model.group_id);
    }
  }

  loadLevel5Groups(level4Id: number) {
    this.level5Groups = this.allGroups.filter(group =>
      group.parent_id === level4Id && group.level === 5
    );

    const selectedGroup = this.allGroups.find(g => g.id === this.model.group_id);
    if (selectedGroup && selectedGroup.level === 5) {
      this.selected_level5_id = this.model.group_id;
    }
  }
  // Level 1 change handler
  onLevel1GroupChange(value: any, skipModelUpdate: boolean = false) {
    console.log('Level 1 changed to:', value);

    // Set both properties
    this.selectedLevel1Id = value;
    this.group_id = value;

    // Reset lower level selections
    this.selected_level2_id = null;
    this.selected_level3_id = null;
    this.selected_level4_id = null;
    this.selected_level5_id = null;
    this.level2Groups = [];
    this.level3Groups = [];
    this.level4Groups = [];
    this.level5Groups = [];

    if (value) {
      const level1Id = Number(value);

      // Get Level 2 groups
      this.level2Groups = this.allGroups.filter(group =>
        group.parent_id === level1Id && group.level === 2
      );

      if (!skipModelUpdate) {
        this.model.group_id = level1Id;
      }
    } else {
      if (!skipModelUpdate) {
        this.model.group_id = null;
      }
    }
  }
  // Level 2 change handler
  onLevel2GroupChange(value: any, skipModelUpdate: boolean = false) {
    console.log('Level 2 changed to:', value);

    this.selected_level2_id = value;

    // Reset lower level selections
    this.selected_level3_id = null;
    this.selected_level4_id = null;
    this.selected_level5_id = null;
    this.level3Groups = [];
    this.level4Groups = [];
    this.level5Groups = [];

    if (value) {
      const level2Id = Number(value);

      // Get Level 3 groups with parent_id = selected_level2_id
      this.level3Groups = this.allGroups.filter(group =>
        group.parent_id === level2Id && group.level === 3
      );

      if (!skipModelUpdate) {
        this.model.group_id = level2Id;
      }
    } else {
      // If level 2 is cleared, revert to level 1
      if (!skipModelUpdate) {
        this.model.group_id = this.group_id;
      }
    }
  }

  // Level 3 change handler
  onLevel3GroupChange(value: any, skipModelUpdate: boolean = false) {
    console.log('Level 3 changed to:', value);

    this.selected_level3_id = value;

    // Reset lower level selections
    this.selected_level4_id = null;
    this.selected_level5_id = null;
    this.level4Groups = [];
    this.level5Groups = [];

    if (value) {
      const level3Id = Number(value);

      // Get Level 4 groups with parent_id = selected_level3_id
      this.level4Groups = this.allGroups.filter(group =>
        group.parent_id === level3Id && group.level === 4
      );

      if (!skipModelUpdate) {
        this.model.group_id = level3Id;
      }
    } else {
      // If level 3 is cleared, revert to level 2
      if (!skipModelUpdate) {
        this.model.group_id = this.selected_level2_id;
      }
    }
  }

  // Level 4 change handler
  onLevel4GroupChange(value: any, skipModelUpdate: boolean = false) {
    console.log('Level 4 changed to:', value);

    this.selected_level4_id = value;

    // Reset lower level selections
    this.selected_level5_id = null;
    this.level5Groups = [];

    if (value) {
      const level4Id = Number(value);

      // Get Level 5 groups with parent_id = selected_level4_id
      this.level5Groups = this.allGroups.filter(group =>
        group.parent_id === level4Id && group.level === 5
      );

      if (!skipModelUpdate) {
        this.model.group_id = level4Id;
      }
    } else {
      // If level 4 is cleared, revert to level 3
      if (!skipModelUpdate) {
        this.model.group_id = this.selected_level3_id;
      }
    }
  }

  // Level 5 change handler
  onLevel5GroupChange(value: any, skipModelUpdate: boolean = false) {
    console.log('Level 5 changed to:', value);

    this.selected_level5_id = value;

    if (value && !skipModelUpdate) {
      this.model.group_id = Number(value);
    } else if (!value && !skipModelUpdate) {
      this.model.group_id = this.selected_level4_id;
    }
  }
  clearGroupSelections() {
    this.group_id = null;
    this.selected_level2_id = null;
    this.selected_level3_id = null;
    this.selected_level4_id = null;
    this.selected_level5_id = null;
    this.level2Groups = [];
    this.level3Groups = [];
    this.level4Groups = [];
    this.level5Groups = [];

  }
  send() { this.ngForm.onSubmit(undefined); }

  removeMobileSpaces(event: any) {
    this.model.mobile = event.target.value.replace(/\s+/g, '');
  }

  validateMobile(): boolean {

    if (!this.model.mobile) {
      this.alertService.showAlert(
        "Warning!",
        "Mobile Number is required.",
        "warning"
      );
      return false;
    }

    const selectedCountry = this.country_list?.find(
      (c: any) => c.id == this.model.country_id
    );
    const isIndia = selectedCountry?.name?.toLowerCase() === 'india';


    if (!isIndia) {
      return true;
    }




    const mobile = this.model.mobile.replace(/\s+/g, '');

    // Only numbers and '/' allowed
    if (!/^[0-9/]+$/.test(mobile)) {
      this.alertService.showAlert(
        "Warning!",
        "Only numbers and '/' are allowed. Example: 8190000092/9965597841",
        "warning"
      );
      return false;
    }

    // Cannot start with /
    if (mobile.startsWith('/')) {
      this.alertService.showAlert(
        "Warning!",
        "Mobile number cannot start with '/'. Example: 8190000092/9965597841",
        "warning"
      );
      return false;
    }

    // Cannot end with /
    if (mobile.endsWith('/')) {
      this.alertService.showAlert(
        "Warning!",
        "Mobile number cannot end with '/'. Please remove the trailing '/'.",
        "warning"
      );
      return false;
    }

    // Cannot contain //
    if (mobile.includes('//')) {
      this.alertService.showAlert(
        "Warning!",
        "Multiple '/' are not allowed together. Example: 8190000092/9965597841",
        "warning"
      );
      return false;
    }

    const numbers = mobile.split('/');

    for (let i = 0; i < numbers.length; i++) {

      const num = numbers[i];

      if (num.length !== 10) {

        if (numbers.length === 1) {
          this.alertService.showAlert(
            "Warning!",
            `Mobile number '${num}' must contain exactly 10 digits.`,
            "warning"
          );
        } else {
          this.alertService.showAlert(
            "Warning!",
            `Invalid mobile number '${num}'. It contains ${num.length} digits. Each mobile number must contain exactly 10 digits.`,
            "warning"
          );
        }

        return false;
      }
    }

    this.model.mobile = mobile;
    return true;
  }

  //   allowMobileInput(event: KeyboardEvent) {
  //   const allowedKeys = [
  //     'Backspace',
  //     'Delete',
  //     'ArrowLeft',
  //     'ArrowRight',
  //     'Tab'
  //   ];

  //   if (allowedKeys.includes(event.key)) {
  //     return;
  //   }

  //   if (!/[0-9/]/.test(event.key)) {
  //     event.preventDefault();
  //   }
  // }

  allowMobileInput(event: KeyboardEvent) {
    const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'];
    if (allowedKeys.includes(event.key)) return;

    const selectedCountry = this.country_list?.find(
      (c: any) => c.id == this.model.country_id
    );
    const isIndia = selectedCountry?.name?.toLowerCase() === 'india';

    if (isIndia && !/[0-9/]/.test(event.key)) {
      event.preventDefault();
    }
  }
  saveFormsubmit(f: NgForm) {
    if (!this.isInactive() && !this.validateMobile()) {
      return;
    }
    if (!this.isInactive() && !this.isBPODepartment && this.model.partner_type === 'Customer' && !this.model.sales_emp_id) {
      this.alertService.showAlert(
        "Warning!",
        "Sales Employee is required At General Tab.",
        "warning"
      );
      return;
    }

    if (!this.isInactive() && !this.isBPODepartment && this.model.partner_type === 'Customer' && !this.model.branch_showroom_id) {
      this.alertService.showAlert(
        "Warning!",
        "Branch is required At General Tab",
        "warning"
      );
      return;
    }
    if (!this.isInactive() && (!this.model.contactPersons || this.model.contactPersons.length === 0)) {
      this.alertService.showAlert(
        "Warning!",
        "At least one Contact Person is required.",
        "warning"
      );
      return;
    }

    if (!this.isInactive() && (!this.model.billing_addresses || this.model.billing_addresses.length === 0)) {
      this.alertService.showAlert(
        "Warning!",
        "At least one Billing Address is required.",
        "warning"
      );
      return;
    }
    // Prepare the data model for submission with all level IDs
    let dataModel = {
      ...this.model,
      // Map the UI selections to database columns
      selected_level1_id: this.selectedLevel1Id,           // Level 1 group
      selected_level2_id: this.selected_level2_id,         // Level 2 group
      selected_level3_id: this.selected_level3_id,         // Level 3 group
      selected_level4_id: this.selected_level4_id,         // Level 4 group
      selected_level5_id: this.selected_level5_id,         // Level 5 group

      // Keep group_id for backward compatibility if needed
      group_id: this.selectedLevel1Id || null
    };

    console.log("dataModel to submit:", dataModel);

    // Rest of your validation and save logic...
    const today = new Date();

    // Check 1: TAX Applicable is required
    if (!dataModel.tax_applicable || dataModel.tax_applicable.trim() === '') {
      this.alertService.showAlert("Warning!", "TAX Applicable should not be left empty.", "warning");
      return;
    }

    let itemId = this.model.id;
    if (itemId == "") {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  addContactPerson() {
    this.modal.open("test");
  }


  removeContactPerson(id: number) {
    this.contactPersons = this.contactPersons.filter(person => person.id !== id);
  }
  selectCountry(country_id: any, mode: string = 'change') {
    // existing bank_list logic
    const country = this.country_list.find((item: any) => item.id == country_id);
    if (country && country.bank_list) {
      this.bank_list = country.bank_list;
    }

    // state cascading logic
    if (country && country.state_list && country.state_list.length > 0) {
      this.state_list = country.state_list || [];
    } else {
      this.state_list = this.all_state_list.filter(
        (item: any) => item.country_id == country_id
      );
    }

    if (mode === 'change') {
      this.city_list = [];
      this.model.state_id = null;
      this.model.city_id = null;
    } else {
      if (this.model.state_id) {
        this.selectState(this.model.state_id, 'edit');
      }
    }
  }

  selectState(state_id: any, mode: string = 'change') {
    const state = this.state_list.find((item: any) => item.id == state_id);
    if (state && state.city_list && state.city_list.length > 0) {
      this.city_list = state.city_list || [];
    } else {
      this.city_list = (this.all_state_list
        .find((s: any) => s.id == state_id)?.city_list) || [];
    }

    if (mode === 'change') {
      this.model.city_id = null;
    }
  }

  selectBank(bank_id: any) {
    for (var i = 0; i < this.bank_list.length; i++) {
      if (this.bank_list[i].id == bank_id) {
        console.log("this.bank_list[i]:", this.bank_list[i]);
        this.model.hb_account_no = this.bank_list[i]?.account_no;
        this.model.hb_branch = this.bank_list[i]?.branch;
        this.model.hb_swift_code = this.bank_list[i]?.swift_code;
      }
    }
  }

  openModal(typemodal: string = "") {
    // this.isModalOpen = true;
    // const content =  this.getAddBranchHtmlContent().subscribe(content => {
    //   this.modalContentService.setContent(content);
    // });
    //     this.isModalOpen = true;
    //this.modalRef1 =  this.modalService.open('lg','Add Item', this.addBranchComponent);
    if (typemodal == "credit_card_type") {
      this.modl = this.modal.open(AddbranchComponent);
      this.modl.componentInstance.openWin = "busiesspartner";
    }
    else {
      this.modl = this.modal.open(AddbranchComponent);
      this.modl.componentInstance.openWin = "busiesspartner";
    }

  }
  openaddModel() {
    let modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    let modalRef = this.modal.open(AddcontactComponent, modalOptions);
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      // Check if warehouse with the same id already exists in selected_whse
      //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      this.contactPersons.push(item);
      this.model?.contactPersons?.push(item);
      console.log("contactPerson2:", this.model.contactPersons);
      modalRef.close();
    });
  }
  openAddGroupModal(level: number): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AddBpGroupComponent, modalOptions);

    let levelText = '';
    switch (level) {
      case 1: levelText = 'Level 1'; break;
      case 2: levelText = 'Sub Group 1'; break;
      case 3: levelText = 'Sub Group 2'; break;
      case 4: levelText = 'Sub Group 3'; break;
      case 5: levelText = 'Level 5'; break;
    }

    modalRef.componentInstance.title = `Add ${levelText} Group`;
    modalRef.componentInstance.openWin = "businesspartner";

    modalRef.componentInstance.model = {
      id: '',
      group_name: '',
      description: '',
      accounts_receivable_id: '',
      down_payment_clearing_account_id: '',
      level: level,
      parent_id: null,
      is_active: 1,
      accounts_receivable: null,
      down_payment_clearing_account: null
    };


    if (level > 1) {
      let parentId = null;
      if (level === 2) {
        parentId = this.selectedLevel1Id;
      } else if (level === 3) {
        parentId = this.selected_level2_id;
      } else if (level === 4) {
        parentId = this.selected_level3_id;
      } else if (level === 5) {
        parentId = this.selected_level4_id;
      }

      if (parentId) {
        modalRef.componentInstance.model.parent_id = parentId;
      }
    }

    modalRef.result.then(
      (result) => {

        if (result) {
          console.log('Group saved successfully:', result);
          this.refreshGroupLists();
          this.toastr.success('Group added successfully', 'Success');
        }
      },
      (reason) => {

        console.log('Modal dismissed:', reason);
      }
    );
  }

  refreshGroupLists() {

    this.apiService.get('businesspartner/getDropdownData')
      .subscribe(
        data => {
          if (data.status === 'success') {
            var dataList = data.data;
            this.group_list = dataList?.bp_group_list || [];

            this.allGroups = this.group_list.map(group => ({
              id: group.id,
              name: group.name,
              level: group.level,
              parent_id: group.parent_id
            }));

            // Refresh Level 1 groups
            this.level1Groups = this.allGroups.filter(group => group.level === 1);

            // Refresh dependent dropdowns based on current selections
            if (this.selectedLevel1Id) {
              this.level2Groups = this.allGroups.filter(group =>
                group.parent_id === this.selectedLevel1Id && group.level === 2
              );
            }

            if (this.selected_level2_id) {
              this.level3Groups = this.allGroups.filter(group =>
                group.parent_id === this.selected_level2_id && group.level === 3
              );
            }

            if (this.selected_level3_id) {
              this.level4Groups = this.allGroups.filter(group =>
                group.parent_id === this.selected_level3_id && group.level === 4
              );
            }

            if (this.selected_level4_id) {
              this.level5Groups = this.allGroups.filter(group =>
                group.parent_id === this.selected_level4_id && group.level === 5
              );
            }

            this.toastr.success('Group lists refreshed', 'Success');
          }
        },
        error => {
          console.error('Error refreshing group lists:', error);
          this.toastr.error('Error refreshing group lists', 'Error');
        }
      );
  }

  oncloseModel() {
    this.modl.close();
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }


  getAddBranchHtmlContent(): Observable<string> {
    return this.http.get('../branch/addbranch/addbranch.component.html', { responseType: 'text' });
  }

  onExpiryDateChange(): void {
    const vatExp = new Date(this.model.vat_exp_date);
    const crExp = new Date(this.model.cr_exp_date);
    const today = new Date();

    vatExp.setHours(0, 0, 0, 0);
    crExp.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);


    if (
      this.model.tax_applicable === 'Yes' &&
      ((this.model.vat_exp_date && vatExp < today) || (this.model.cr_exp_date && crExp < today))
    ) {
      this.model.is_active = 0;
      console.log("Status set to In-active (0)");
    } else if (this.model.tax_applicable === 'Yes' &&
      ((this.model.vat_exp_date && vatExp >= today) || (this.model.cr_exp_date && crExp >= today))) {
      this.model.is_active = 1;
      console.log("Status set to active (1)");
    }
  }
  saveItem(model: any) {
    this.apiService.post('businesspartner/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setBPDataList(data.data);

            // ✅ Close modal with the saved data
            if (this.modelType === 'Model') {
              this.activeModal.close(data.data);
            } else {
              this.back();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.alertService.showAlert(
            "Warning!",
            error?.error?.message || "Something went wrong.",
            "warning"
          );
        }
      );
  }
  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('businesspartner/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setBPDataList(data.data);
            this.cdr.detectChanges();

            // ✅ Close modal with the updated data
            if (this.modelType === 'Model') {
              this.activeModal.close(data.data);
            } else {
              this.closeTabAndModal();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.alertService.showAlert(
            "Warning!",
            error?.error?.message || "Something went wrong.",
            "warning"
          );
        }
      );
  }

  private closeTabAndModal() {
    console.log("Closing tab and modal");

    // Step 1: Close the tab first
    if (this.tabId) {
      console.log("Closing tab with ID:", this.tabId);
      this.tabService.closeTab(this.tabId); // or whatever method closes the tab
    }

    // Step 2: Then close the modal
    setTimeout(() => {
      console.log("Closing modal");
      this.activeModal.close();
    }, 100);
  }

  back() {
    console.log("Back called with modelType:", this.modelType, "tabId:", this.tabId);

    if (this.modelType === 'Card') {
      this.closeTabAndModal();
    } else {
      this.activeModal.close();
    }
  }
  openGLLedger(): void {
    if (!this.model.id) return;

    const opts: NgbModalOptions = {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
      centered: true
    };

    const modalRef = this.modal.open(FindJournalentryComponent, opts);

    let glAccountId = null;
    if (this.model.partner_type === 'Customer') {
      glAccountId = this.model.accounts_receivable_id;
    } else if (this.model.partner_type === 'Supplier' || this.model.partner_type === 'Vendor') {
      glAccountId = this.model.accounts_receivable_id || this.model.accounts_payable_id;
    }

    modalRef.componentInstance.gl_account_id = glAccountId;
    modalRef.componentInstance.bp_id = this.model.id;
    modalRef.componentInstance.bp_type = this.model.partner_type?.toLowerCase();
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "sales_emp") {
      modalRef = this.modal.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.sales_emp = item;
        this.model.sales_emp_id = item.id;

        modalRef.close();
      });
    }
    else if (type == "accounts_receivable") {
      if (this.isAccountsReceivableLocked()) {
        this.showLockedAccountAlert(this.model.partner_type === 'Supplier' ? 'Accounts Payable' : 'Accounts Receivable');
        return;
      }
      modalRef = this.modal.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        this.model.accounts_receivable_id = item.id;
        this.model.accounts_receivable_no = item.account_no;
        this.model.accounts_receivable_name = item.account_name;
        modalRef.close();
      });
    }
    else if (type == "accounts_downpayment") {
      if (this.isAccountsDownpaymentLocked()) {
        this.showLockedAccountAlert('Down Payment Clearing Account');
        return;
      }
      modalRef = this.modal.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        this.model.accounts_downpayment_id = item.id;
        this.model.accounts_downpayment_no = item.account_no;
        this.model.accounts_downpayment_name = item.account_name;
        modalRef.close();
      });
    }
  }

  getCommonDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(
      data => {
        const dataList = data.data;
        // this.sales_emp_list = dataList?.sales_emp_list || [];
        this.branchshowroom_list = dataList?.branchshowroom_list || []; // Make sure this is set

      },
      error => {
        console.error('Error fetching dropdown data:', error);
      }
    );
  }


  onGroupChange(event: any) {
    const selectedGroupId = event.target.value;

    if (selectedGroupId) {

      this.getGroupDetails(selectedGroupId);

    } else {

      // this.resetGroupDetails();
    }
  }

  getGroupDetails(groupId: number) {

    this.loading = true;

    this.apiService.get(`bp-group/${groupId}`)
      .subscribe(
        data => {
          if (data.status === 'success') {
            const groupDetails = data.data;

            console.log('Group Details:', groupDetails);

            this.autoFillFromGroup(groupDetails);


          } else {
            this.toastr.error('Failed to load group details', 'Error');
          }
          this.loading = false;
        },
        error => {
          console.error('Error loading group details:', error);
          this.toastr.error('Error loading group details', 'Error');
          this.loading = false;
        }
      );
  }

  autoFillFromGroup(groupDetails: any) {
    console.log('Auto-filling from group:', groupDetails);


    if (groupDetails.accounts_receivable_id) {

      this.model.accounts_receivable_id = groupDetails.accounts_receivable_id;


      this.model.accounts_receivable_no = groupDetails.accounts_receivable?.account_no || '';
      this.model.accounts_receivable_name = groupDetails.accounts_receivable?.account_name || '';


      this.model.accounts_receivable = groupDetails.accounts_receivable;
    } else {

      this.model.accounts_receivable_id = null;
      this.model.accounts_receivable_no = '';
      this.model.accounts_receivable_name = '';
      this.model.accounts_receivable = null;
    }


    if (groupDetails.down_payment_clearing_account_id) {

      this.model.accounts_downpayment_id = groupDetails.down_payment_clearing_account_id;


      this.model.accounts_downpayment_no = groupDetails.down_payment_clearing_account?.account_no || '';
      this.model.accounts_downpayment_name = groupDetails.down_payment_clearing_account?.account_name || '';


      this.model.down_payment_clearing_account = groupDetails.down_payment_clearing_account;
    } else {

      this.model.accounts_downpayment_id = null;
      this.model.accounts_downpayment_no = '';
      this.model.accounts_downpayment_name = '';
      this.model.down_payment_clearing_account = null;
    }



    console.log('Model after auto-fill:', this.model);
  }

  // Add these methods to your AddpartnerComponent class

  /**
   * Add a single address to the appropriate list
   */
  addAddress(address: any) {
    if (address.address_type === 'billing_address') {
      if (!this.model.billing_addresses) {
        this.model.billing_addresses = [];
      }
      this.model.billing_addresses.push(address);
      this.toastr.success('Billing address added successfully', 'Success');
    } else if (address.address_type === 'shipping_address') {
      if (!this.model.shipping_addresses) {
        this.model.shipping_addresses = [];
      }
      this.model.shipping_addresses.push(address);
      this.toastr.success('Shipping address added successfully', 'Success');
    }
  }

  /**
   * Add both billing and shipping addresses at once (when checkbox is checked)
   */
  addBothAddresses(addressData: any) {
    console.log('Adding both addresses:', addressData);

    // Add primary address (the one from the modal that was opened)
    if (addressData.primary.address_type === 'billing_address') {
      if (!this.model.billing_addresses) {
        this.model.billing_addresses = [];
      }
      // Check if this is an update or new
      const existingIndex = this.model.billing_addresses.findIndex(a => a.id === addressData.primary.id);
      if (existingIndex !== -1) {
        this.model.billing_addresses[existingIndex] = addressData.primary;
      } else {
        this.model.billing_addresses.push(addressData.primary);
      }
    } else if (addressData.primary.address_type === 'shipping_address') {
      if (!this.model.shipping_addresses) {
        this.model.shipping_addresses = [];
      }
      // Check if this is an update or new
      const existingIndex = this.model.shipping_addresses.findIndex(a => a.id === addressData.primary.id);
      if (existingIndex !== -1) {
        this.model.shipping_addresses[existingIndex] = addressData.primary;
      } else {
        this.model.shipping_addresses.push(addressData.primary);
      }
    }

    // Add secondary address (the one created by checkbox)
    if (addressData.secondary.address_type === 'billing_address') {
      if (!this.model.billing_addresses) {
        this.model.billing_addresses = [];
      }
      // Secondary is always new (no ID)
      this.model.billing_addresses.push(addressData.secondary);
    } else if (addressData.secondary.address_type === 'shipping_address') {
      if (!this.model.shipping_addresses) {
        this.model.shipping_addresses = [];
      }
      // Secondary is always new (no ID)
      this.model.shipping_addresses.push(addressData.secondary);
    }

    const primaryType = addressData.primaryType;
    const otherType = primaryType === "Billing Address" ? "Shipping Address" : "Billing Address";
    this.toastr.success(`${primaryType} and ${otherType} added successfully`, 'Success');
  }
  /**
   * Update an existing address
   */
  updateAddress(address: any) {
    if (address.address_type === 'billing_address') {
      const index = this.model.billing_addresses.findIndex(a => a.id === address.id);
      if (index !== -1) {
        this.model.billing_addresses[index] = address;
        this.toastr.success('Billing address updated successfully', 'Success');
      }
    } else if (address.address_type === 'shipping_address') {
      const index = this.model.shipping_addresses.findIndex(a => a.id === address.id);
      if (index !== -1) {
        this.model.shipping_addresses[index] = address;
        this.toastr.success('Shipping address updated successfully', 'Success');
      }
    }
  }

  /**
   * Delete an address
   */
  deleteAddress(address: any) {
    if (address.address_type === 'billing_address') {
      this.model.billing_addresses = this.model.billing_addresses.filter(a => a.id !== address.id);
      this.toastr.success('Billing address deleted successfully', 'Success');
    } else if (address.address_type === 'shipping_address') {
      this.model.shipping_addresses = this.model.shipping_addresses.filter(a => a.id !== address.id);
      this.toastr.success('Shipping address deleted successfully', 'Success');
    }
  }

  /**
   * Set default address
   */
  setDefaultAddress(address: any) {
    if (address.address_type === 'billing_address') {
      // Remove default from other billing addresses
      this.model.billing_addresses.forEach(a => a.is_default = false);
      // Set this as default
      const target = this.model.billing_addresses.find(a => a.id === address.id);
      if (target) {
        target.is_default = true;
        this.toastr.success('Default billing address set', 'Success');
      }
    } else if (address.address_type === 'shipping_address') {
      // Remove default from other shipping addresses
      this.model.shipping_addresses.forEach(a => a.is_default = false);
      // Set this as default
      const target = this.model.shipping_addresses.find(a => a.id === address.id);
      if (target) {
        target.is_default = true;
        this.toastr.success('Default shipping address set', 'Success');
      }
    }
  }


  onNavChange(event: any) {
    if ((event.nextId === 10 || event.nextId === 11 || event.nextId === 12) && this.model.id && !this.historyLoaded) {
      this.getBpHistory();
    }
  }

  getBpHistory(forceRefresh: boolean = false) {
    if (!this.model.id) return;

    this.historyLoading = true;
    this.apiService.get('businesspartner/getHistory/' + this.model.id)
      .subscribe(
        data => {
          if (data.status === 'success') {
            this.bpHistoryList = data.data || [];
            console.log('Sample invoice row:', this.bpHistoryList.find(h => h.doc_type === 'Sales Invoice'));
            console.log('Sample SO row:', this.bpHistoryList.find(h => h.doc_type === 'Sales Order'));
            this.historyLoaded = true;
            this.applyHistoryFilter();
          } else {
            this.toastr.error(data.message || 'Failed to load history', 'Error');
          }
          this.historyLoading = false;
        },
        error => {
          console.error('Error loading BP history:', error);
          this.historyLoading = false;
        }
      );
  }

  applyHistoryFilter() {
    this.historyPage = 1;
    this.vendorHistoryPage = 1;
    let list = [...this.bpHistoryList];

    if (this.historyFromDate) {
      const from = new Date(this.historyFromDate);
      list = list.filter(h => h.document_date && new Date(h.document_date) >= from);
    }

    if (this.historyToDate) {
      const to = new Date(this.historyToDate);
      to.setHours(23, 59, 59, 999);
      list = list.filter(h => h.document_date && new Date(h.document_date) <= to);
    }

    // Vendor History tab: Purchase Order docs only, date-filtered.
    this.filteredVendorHistoryList = [...list.filter(h => h.doc_type === 'Purchase Order')];

    // Sales Order History tab: Sales Order docs only, date-filtered.
    this.filteredSalesOrderHistoryList = [...list.filter(h => h.doc_type === 'Sales Order')];

    // General History tab: same as before, minus Purchase Order and Sales Order rows.
    let generalList = list.filter(h => h.doc_type !== 'Purchase Order' && h.doc_type !== 'Sales Order');
    if (this.historyDocType) {
      generalList = generalList.filter(h => h.doc_type === this.historyDocType);
    }

    // Recompute running balance for the filtered view
    let runningBalance = 0;
    this.filteredHistoryList = generalList.map(h => {
      runningBalance += this.getDisplayDebit(h) - this.getDisplayCredit(h);
      return { ...h, running_balance: runningBalance };
    });
  }

  clearHistoryFilter() {
    this.historyFromDate = '';
    this.historyToDate = '';
    this.historyDocType = '';
    this.applyHistoryFilter();
  }

  // private isClosedStatus(status: string): boolean {
  //   if (!status) return false;
  //   const s = status.toLowerCase();
  //   return s.includes('closed') || s.includes('paid') || s.includes('completed');
  // }

  // isRowClosed(h: any): boolean {
  //   return this.isClosedStatus(h?.status);
  // }

  getTotalDebit(): number {
    return (this.filteredHistoryList || []).reduce((sum, h) => sum + this.getDisplayDebit(h), 0);
  }

  getTotalCredit(): number {
    return (this.filteredHistoryList || []).reduce((sum, h) => sum + this.getDisplayCredit(h), 0);
  }
  //   getTotalDebit(): number {
  //   return (this.filteredHistoryList || [])
  //     .filter(h => !this.isClosedStatus(h.status))
  //     .reduce((sum, h) => sum + this.getDisplayDebit(h), 0);
  // }

  // getTotalCredit(): number {
  //   return (this.filteredHistoryList || [])
  //     .filter(h => !this.isClosedStatus(h.status))
  //     .reduce((sum, h) => sum + this.getDisplayCredit(h), 0);
  // }

  getVendorPOTotal(): number {
    return (this.filteredVendorHistoryList || []).reduce((sum, h) => sum + (h.total_amount || 0), 0);
  }
  getDisplayDebit(h: any): number {
    if (h.doc_type === 'BP Opening Balance') {
      const net = (h.debit || 0) - (h.credit || 0);
      if (this.model.partner_type === 'Customer') {
        // Customer: positive opening balance -> Debit
        return net < 0 ? Math.abs(net) : 0;
      }
      return net > 0 ? net : 0;
    }
    return h.debit || 0;
  }

  getDisplayCredit(h: any): number {
    if (h.doc_type === 'BP Opening Balance') {
      const net = (h.debit || 0) - (h.credit || 0);
      if (this.model.partner_type === 'Customer') {
        // Customer: negative opening balance -> Credit
        return net > 0 ? net : 0;
      }
      return net < 0 ? Math.abs(net) : 0;
    }
    return h.credit || 0;
  }

  getClosingBalance(): number {
    const list = this.filteredHistoryList || [];
    return list.length ? list[list.length - 1].running_balance : 0;
  }
  // getClosingBalance(): number {
  //   // Derived from the same non-closed totals above, since the stored
  //   // running_balance on each row is cumulative over ALL rows (closed included).
  //   return this.getTotalDebit() - this.getTotalCredit();
  // }

  getLastRunningBalance(): number {
    const list = this.filteredHistoryList || [];
    return list.length ? list[list.length - 1].running_balance : 0;
  }


  get pagedHistoryList(): any[] {
    const start = (this.historyPage - 1) * this.historyPageSize;
    return (this.filteredHistoryList || []).slice(start, start + this.historyPageSize);
  }

  get historyTotalPages(): number {
    return Math.max(1, Math.ceil((this.filteredHistoryList?.length || 0) / this.historyPageSize));
  }

  goToHistoryPage(page: number): void {
    if (page < 1 || page > this.historyTotalPages) return;
    this.historyPage = page;
  }

  onHistoryPageSizeChange(): void {
    this.historyPage = 1;
  }

  get pagedVendorHistoryList(): any[] {
    const start = (this.vendorHistoryPage - 1) * this.vendorHistoryPageSize;
    return (this.filteredVendorHistoryList || []).slice(start, start + this.vendorHistoryPageSize);
  }

  get vendorHistoryTotalPages(): number {
    return Math.max(1, Math.ceil((this.filteredVendorHistoryList?.length || 0) / this.vendorHistoryPageSize));
  }

  goToVendorHistoryPage(page: number): void {
    if (page < 1 || page > this.vendorHistoryTotalPages) return;
    this.vendorHistoryPage = page;
  }

  onVendorHistoryPageSizeChange(): void {
    this.vendorHistoryPage = 1;
  }
  getDocBadgeClass(docType: string): string {
    if (!docType) return 'badge-default';
    if (docType.includes('Sales')) return 'badge-sales';
    if (docType.includes('Purchase')) return 'badge-purchase';
    if (docType.includes('Payment')) return 'badge-payment';
    if (docType.includes('Journal')) return 'badge-journal';
    if (docType.includes('Reconciliation')) return 'badge-reconcile';
    return 'badge-default';
  }

  getStatusBadgeClass(status: string): string {
    if (!status) return 'badge-default';
    const s = status.toLowerCase();          // only used for matching, not for display
    if (s.includes('open') || s.includes('pending')) return 'status-open';
    if (s.includes('posted')) return 'status-posted';
    if (s.includes('closed') || s.includes('paid') || s.includes('completed')) return 'status-closed';
    if (s.includes('cancelled') || s.includes('void')) return 'status-cancelled';
    return 'badge-default';
  }

  getReconcileBadgeClass(reconcileStatus: string): string {
    if (!reconcileStatus) return '';
    const s = reconcileStatus.toLowerCase();
    if (s.includes('partial')) return 'reconcile-partial';
    if (s.includes('unreconciled') || s.includes('open')) return 'reconcile-unreconciled';
    if (s.includes('reconciled') || s.includes('closed')) return 'reconcile-reconciled';
    return '';
  }


  onReconcile(): void {
    const defaultTitle = 'Internal Reconciliation';
    console.log("bptypebeforeReconile", this.model);

    this.reconciliationHandoff.set({
      bp_id: this.model.id,
      bp_type: this.model.code1,
      bp_name: this.model.name
    });

    this.tabService.changeMenuType(
      'Add ' + defaultTitle,
      AddReconciliationComponent,
      'finance/internal-reconciliation/add',
      0,       // itemId
      8239     // menuId
    );
  }

  viewHistoryDocument(h: any): void {
    if (!h || !h.doc_type || !h.doc_id) return;

    if (h.doc_type === 'Internal Reconciliation') {
      this.tabService.changeMenuType('View Internal Reconciliation', AddReconciliationComponent, 'finance/internal-reconciliation/view', h.doc_id, 0);
      return;
    }

    const docTypeMap: { [key: string]: string } = {
      'Sales Advance Payment': 'Sales Advance',
      'Purchase Advance Payment': 'Purchase Advance',
      'BP Opening Balance': 'Bp Opening',
      'Purchase Order': 'Purchase Orders',
      'Sales Order': 'Sales Orders',
    };

    const viewerDocType = docTypeMap[h.doc_type] || h.doc_type;
    this.modalService.viewDocument(viewerDocType, h.doc_id);
  }

  // Add an entry here for each doc_type once you have its edit component/route/menuId
  // from that module's own list screen (same pattern as ArInvoiceComponent.editItem()).
  private historyEditConfig: {
    [key: string]: {
      component: any;
      routePrefix: string;
      menuId: number;
      isEditable?: (h: any) => boolean; // optional override; default requires status === 'Open'
    }
  } = {
      'Sales Invoice': { component: AddinvoiceComponent, routePrefix: 'sales/invoice/edit/', menuId: 0 }, // TODO: set real Sales Invoice menuId
      'Outgoing Payment': {
        component: AddOutgoingComponent, routePrefix: 'payments/outgoing/edit/', menuId: 0, // TODO: set real Outgoing Payments menuId
        isEditable: (h: any) => h.status !== 'Cancelled' && h.status !== 'Void'
      },
      'Incoming Payment': {
        component: AddIncomingComponent, routePrefix: 'payments/incoming/edit/', menuId: 0, // TODO: set real Incoming Payments menuId
        isEditable: (h: any) => h.status !== 'Cancelled' && h.status !== 'Void'
      },
      'Sales Order': { component: AddSalesOrderComponent, routePrefix: 'sales/orders/edit/', menuId: 0 }, // TODO: set real Sales Order menuId — default isEditable (status === 'Open') matches this screen's own rule
      'Purchase Order': {
        component: AddPurchaseOrderComponent, routePrefix: 'purchase/orders/edit/', menuId: 0, // TODO: set real Purchase Order menuId
        isEditable: (h: any) => h.status === 'Open' || h.status === 'Pending'
      }
    };

  isHistoryDocEditable(h: any): boolean {
    if (!h || !h.doc_type) return false;
    const config = this.historyEditConfig[h.doc_type];
    if (!config) return false;
    return config.isEditable ? config.isEditable(h) : h.status === 'Open';
  }

  editHistoryDocument(h: any): void {
    console.log('editHistoryDocument called with:', h); // TEMP DEBUG — remove once working
    if (!h || !h.doc_type || !h.doc_id) {
      console.warn('editHistoryDocument: missing doc_type or doc_id, aborting', h); // TEMP DEBUG
      return;
    }
    const config = this.historyEditConfig[h.doc_type];
    if (!config) {
      console.warn('editHistoryDocument: no historyEditConfig entry for', h.doc_type); // TEMP DEBUG
      return;
    }
    if (!this.isHistoryDocEditable(h)) {
      console.warn('editHistoryDocument: isHistoryDocEditable returned false', h); // TEMP DEBUG
      return;
    }

    this.tabService.changeMenuType(
      'Edit ' + h.doc_type,
      config.component,
      config.routePrefix + h.doc_id,
      h.doc_id,
      config.menuId
    );
  }

  exportHistoryToExcel(): void {
    const list = this.filteredHistoryList || [];

    if (!list.length) {
      this.toastr.warning('No history data to export', 'Warning');
      return;
    }

    // Build a clean, formatted row set for the sheet
    const exportRows = list.map(h => ({
      'Doc Type': h.doc_type || '',
      'Doc No': h.doc_no || '',
      // 'Customer Order No': h.customer_order_no || '',
      [this.model.partner_type === 'Supplier' ? 'Bill/DO No' : 'Customer Order No']:
        (this.model.partner_type === 'Supplier' ? h.bill_do_no : h.customer_order_no) || '',
      'Posting Date': h.posting_date ? this.formatDateForExcel(h.posting_date) : '',
      'Due Date': h.due_date ? this.formatDateForExcel(h.due_date) : '',
      'Reference': h.reference || '',
      'GL/Account Name': h.gl_account_name || '',
      'Debit': this.getDisplayDebit(h),
      'Credit': this.getDisplayCredit(h),
      'Running Balance': h.running_balance != null ? Number(h.running_balance) : 0,
      'Status': h.status || '',
      'Reconcile Status': h.reconcile_status || '',
      'Remarks': h.remarks || ''
    }));

    // Append a totals row
    exportRows.push({
      'Doc Type': 'TOTALS',
      'Doc No': '',
      // 'Customer Order No': '',
      [this.model.partner_type === 'Supplier' ? 'Bill/DO No' : 'Customer Order No']: '',
      'Posting Date': '',
      'Due Date': '',
      'Reference': '',
      'GL/Account Name': '',
      'Debit': this.getTotalDebit(),
      'Credit': this.getTotalCredit(),
      'Running Balance': this.getClosingBalance(),
      'Status': '',
      'Reconcile Status': '',
      'Remarks': ''
    } as any);

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportRows);

    // Reasonable column widths
    worksheet['!cols'] = [
      { wch: 18 }, // Doc Type
      { wch: 16 }, // Doc No
      { wch: 16 }, // Customer Order No
      { wch: 12 }, // Posting Date
      { wch: 12 }, // Due Date
      { wch: 20 }, // Reference
      { wch: 22 }, // GL/Account Name
      { wch: 14 }, // Debit
      { wch: 14 }, // Credit
      { wch: 16 }, // Running Balance
      { wch: 12 }, // Status
      { wch: 16 }, // Reconcile Status
      { wch: 30 }  // Remarks
    ];

    const workbook: XLSX.WorkBook = {
      Sheets: { 'History': worksheet },
      SheetNames: ['History']
    };

    const bpName = (this.model?.name || 'BusinessPartner').replace(/[^a-z0-9]/gi, '_');
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `BP_History_${bpName}_${dateStr}.xlsx`;

    XLSX.writeFile(workbook, fileName);
    this.toastr.success('History exported to Excel', 'Success');
  }

  private formatDateForExcel(dateVal: any): string {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  getSalesOrderTotal(): number {
    return (this.filteredSalesOrderHistoryList || []).reduce((sum, h) => sum + (h.total_amount || 0), 0);
  }

  getInvoiceTotalForSO(so: any): number {
    if (!so || !so.doc_no) return 0;
    return (this.bpHistoryList || [])
      .filter(h => h.doc_type === 'Sales Invoice' && h.remarks && h.remarks.includes(so.doc_no))
      .reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  }

  getInvoiceGrandTotal(): number {
    return (this.filteredSalesOrderHistoryList || [])
      .reduce((sum, so) => sum + this.getInvoiceTotalForSO(so), 0);
  }

  get pagedSalesOrderHistoryList(): any[] {
    const start = (this.salesOrderHistoryPage - 1) * this.salesOrderHistoryPageSize;
    return (this.filteredSalesOrderHistoryList || []).slice(start, start + this.salesOrderHistoryPageSize);
  }

  get salesOrderHistoryTotalPages(): number {
    return Math.max(1, Math.ceil((this.filteredSalesOrderHistoryList?.length || 0) / this.salesOrderHistoryPageSize));
  }

  goToSalesOrderHistoryPage(page: number): void {
    if (page < 1 || page > this.salesOrderHistoryTotalPages) return;
    this.salesOrderHistoryPage = page;
  }

  onSalesOrderHistoryPageSizeChange(): void {
    this.salesOrderHistoryPage = 1;
  }
  canViewSalesOrderHistoryTab(): boolean {
    return this.model.partner_type === 'Customer';
  }
}
