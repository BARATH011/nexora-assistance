import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { UsersService } from 'src/app/_services/users.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindInstallCompletionComponent } from '../../install-completion/find-install-completion/find-install-completion.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';


@Component({
  selector: 'app-add-service-contract',
  templateUrl: './add-service-contract.component.html',
  styleUrls: ['./add-service-contract.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddServiceContractComponent {
  // ========== SECTION 1: ViewChild & Template Variables ==========
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  // ========== SECTION 2: Input Properties ==========
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  // ========== SECTION 3: Component State Variables ==========
  // Context Menu
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;



  // Button Configs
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

  // Data & UI State
  inputValue: string = '';
  isReadOnly: boolean = true;
  print_flg: boolean;
  loading = false;
  returnUrl: string | undefined;
  errors: Array<string> = [];
  editMode: boolean = false;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;
  btnName: any;
  is_disabled: boolean = false;

  // File & Attachments
  fileUrl = DattaConfig.fileUrl;
  types = "service_contract";
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;

  // Dropdown Lists
  // contract_type_list = ['AMC', 'MMC', 'On-Call'];
  contract_type_list: any = [];

  billing_frequency_list = ['Monthly', 'Quarterly', 'Half-Yearly', 'One-Time'];
  yes_no_list = ['Yes', 'No'];
  customer_list: any = [];
  branch_list: any = [];


  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  serviceContractForm!: FormGroup;
  // ==================== MODEL  ====================
  model: any = {
    status: 'Open',
    contract_no: '',
    contract_date: new Date().toISOString().slice(0, 10),
    start_date: '',
    end_date: '',
    contract_type: '',
    service_type: '',
    owner_id: null,
    owner: { last_name: '', first_name: '' },

    // HEADER Customer (same as your install completion)
    customer_id: '',
    customer: null,
    customer_name: '',

    equipment_info: [{
      id: '',
      s_no: '1',
      item_no: '',
      item_id: '',
      item_code: '',
      item_name: '',
      description: '',
      uom: '',
      qty: '',
      remarks: '',
      is_deleted: false
    }],

    // CUSTOMER DETAILS TAB - Object (same as your installation_checklist)
    customer_details: {
      branch_location: '',
      contact_person: '',
      mobile_number: '',
      email_id: ''
    },

    // SERVICE COVERAGE TAB - Object
    service_coverage: {
      no_of_preventive_visits: 0,
      breakdown_visits_allowed: 0,
      response_time_hours: '',
      resolution_time_hours: ''
    },

    // SPARE & BILLING TAB - Object
    spare_billing: {
      spares_included: 'No',
      spares_discount_percentage: 0,
      consumables_included: 'No',
      labour_charges_included: 'No',
      travel_charges_included: 'No'
    },

    // COMMERCIAL PAYMENT TAB - Object
    commercial_payment: {
      contract_value: 0,
      gst_percentage: 0,
      total_contract_amount: 0,
      billing_frequency: 'Monthly',
      payment_terms: ''
    },

    // SLA PENALTY TAB - Object
    sla_penalty: {
      sla_applicable: 'No',
      penalty_applicable: 'No',
      penalty_percentage_or_amount: '',
      service_exclusions: ''
    },

    // INTERNAL CONTROLS TAB - Object
    internal_controls: {
      assigned_service_manager_id: '',
      assigned_service_manager: null,
      assigned_service_technician_id: '',
      assigned_service_technician: null
    },

    // REMARKS ATTACHMENTS TAB - Object
    remarks_attachments: {
      internal_remarks: '',
      customer_remarks: '',
      attachments_list: []
    }
  };

  // Subscription
  private subscription: Subscription;

  // ========== SECTION 4: Constructor & Dependencies ==========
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

  // ========== SECTION 5: Angular Lifecycle Hooks ==========
  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    // this.contract_type_list = this.getDefaultBranch();
    this.getDropdownData();
    this.getContractType();
    this.serviceContractForm = this.fb.group({
      contract_date: [''],
      start_date: [''],
      end_date: ['']
    });
    this.createEmptyItem

  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  // ========== SECTION 6: Initialization Methods ==========
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_contract', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_contract', this.model);
  }

  // ========== SECTION 7: Setup Methods ==========
  setupAddMode() {
    this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.resetModel();
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }
  // ==================== RESET MODEL ====================
  private resetModel() {
    this.model = {
      status: 'Open',
      contract_no: '',
      contract_date: this.current_date.toISOString().slice(0, 10),
      start_date: '',
      end_date: '',
      contract_type: '',
      service_type: '',
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },

      // HEADER fields
      customer_id: '',
      customer: null,
      customer_name: '',
      branch_location: '',
      contact_person: '',
      mobile_number: '',
      email_id: '',

      equipment_info: [{
        id: '',
        s_no: '1',
        item_no: '',
        item_id: '',
        item_code: '',
        item_name: '',
        description: '',
        uom: '',
        qty: '',
        remarks: '',
        is_deleted: false
      }],


      // CUSTOMER DETAILS TAB
      customer_details: {
        branch_location: '',
        contact_person: '',
        mobile_number: '',
        email_id: ''
      },

      // SERVICE COVERAGE TAB
      service_coverage: {
        no_of_preventive_visits: 0,
        breakdown_visits_allowed: 0,
        response_time_hours: '',
        resolution_time_hours: ''
      },

      // SPARE & BILLING TAB
      spare_billing: {
        spares_included: 'No',
        spares_discount_percentage: 0,
        consumables_included: 'No',
        labour_charges_included: 'No',
        travel_charges_included: 'No'
      },

      // COMMERCIAL PAYMENT TAB
      commercial_payment: {
        contract_value: 0,
        gst_percentage: 0,
        total_contract_amount: 0,
        billing_frequency: 'Monthly',
        payment_terms: ''
      },

      // SLA PENALTY TAB
      sla_penalty: {
        sla_applicable: 'No',
        penalty_applicable: 'No',
        penalty_percentage_or_amount: '',
        service_exclusions: ''
      },

      // INTERNAL CONTROLS TAB
      internal_controls: {
        assigned_service_manager_id: '',
        assigned_service_manager: null,
        assigned_service_technician_id: '',
        assigned_service_technician: null
      },

      // REMARKS ATTACHMENTS TAB
      remarks_attachments: {
        internal_remarks: '',
        customer_remarks: '',
        attachments_list: []
      }
    };
  }

  // ========== SECTION 8: Data Fetching Methods ==========
  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.branch_list = dataList?.userbranch_list;
      });
  }

  getContractType() {
    this.apiService.get('service-type/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.contract_type_list = dataList?.service_type_list;
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          console.log('data', data.data)
          this.model.contract_no = data.data;
        } else {
          this.model.contract_no = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

  getItemData(item_id: any) {
    this.apiService.get('service-contract/' + item_id)
      .subscribe(data => {
        this.model = data.data;
        this.addInput();

        this.initializeContextMenus();
      });
  }

  // ========== SECTION 9: CRUD Operations ==========
  saveFormsubmit(f: NgForm) {
    if (!this.model.customer_id) {
      this.alertService.showAlert("Warning!", `Customer is required.`, "warning");
      return;
    }

    const itemId = this.model.id;
    if (itemId == "" || itemId == undefined) {
      this.saveItem(this.model);
    } else {
      this.updateItem(this.model);
    }
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('service-contract/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          this.toastr.error('Error saving service contract', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService.post('service-contract/update/' + itemId, model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating service contract:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  // ========== SECTION 10: Modal & Selection Methods ==========
  openAddModal(type: string, index: any = ''): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;
    switch (type) {
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
      case 'service_manager':
        this.openServiceManagerModal(modalOptions);
        break;
      case 'service_technician':
        this.openServiceTechnicianModal(modalOptions);
        break;
      case 'install_cmpl':
        this.openCompletionModal(modalRef, modalOptions);
        break;
      case 'items':
        this.openItemsModal(modalOptions, index);
        break;
    }
  }

  private openCustomerModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadCustomerDetails(item);
      modalRef.close();
    });
  }

  private openServiceManagerModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadServiceManagerDetails(item);
      modalRef.close();
    });
  }

  private openServiceTechnicianModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadServiceTechnicianDetails(item);
      modalRef.close();
    });
  }

  private openItemsModal(modalOptions: NgbModalOptions, index: any) {
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
      this.handleSelectedItems(selectedItems, index);
      modalRef.close();
    });
  }

  private handleSelectedItems(selectedItems: any[], index: any) {
    if (!selectedItems || selectedItems.length === 0) return;

    let targetIndex = index;
    if (index === '' || index === undefined) {
      const emptyRowIndex = this.model.equipment_info.findIndex(
        (item) => !item.item_no || item.item_no === '',
      );
      targetIndex = emptyRowIndex !== -1 ? emptyRowIndex : this.model.equipment_info.length;
    }

    selectedItems.forEach((item, i) => {
      const itemIndex = targetIndex + i;
      if (itemIndex >= this.model.equipment_info.length) {
        const nextSNo = this.model.equipment_info.length + 1;
        this.model.equipment_info.push(this.createEmptyItem(nextSNo.toString()));
      }
      this.populateItemData(this.model.equipment_info[itemIndex], item);
    });

    this.addInput();
  }

  private populateItemData(targetItem: any, sourceItem: any) {
    targetItem.item_no = sourceItem.item_no || sourceItem.code || sourceItem.item_code || '';
    targetItem.item_code = sourceItem.item_code || sourceItem.code || sourceItem.item_no || '';
    targetItem.item_name = sourceItem.item_name || sourceItem.name || sourceItem.description || '';
    targetItem.item_id = sourceItem.item_id || sourceItem.id || '';
    targetItem.description = sourceItem.description || sourceItem.name || '';
    targetItem.uom = sourceItem.uom || sourceItem.uom_code || sourceItem.uom_name || '';
    targetItem.motor_warranty_period_end_date = sourceItem.motor_warranty_period_end_date || 'N/A';
    targetItem.other_parts_warranty = sourceItem.other_parts_warranty || null;
    targetItem.other_parts_warranty_period_end_date = sourceItem.other_parts_warranty_period_end_date || 'N/A';
    targetItem.motor_warranty_period_start_date = sourceItem.motor_warranty_period_start_date || 'N/A';
    targetItem.other_parts_warranty_period_start_date = sourceItem.other_parts_warranty_period_start_date || 'N/A';
  }

  private createEmptyItem(sNo: string) {
    return {
      id: '',
      s_no: sNo,
      item_no: '',
      item_code: '',
      item_name: '',
      description: '',
      uom: '',
      qty: '',
      remarks: '',
      is_deleted: false
    };
  }

  addInput() {
    const allItemsHaveIds = this.model.equipment_info.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      const nextSNo = this.model.equipment_info.length + 1;
      this.model.equipment_info.push(this.createEmptyItem(nextSNo.toString()));
    }
    this.model.equipment_info = [...this.model.equipment_info];
  }

  deleteItem(item: any, index: number): void {
    this.model.equipment_info.splice(index, 1);
    this.model.equipment_info = [...this.model.equipment_info];
  }

  trackById(index: number, item: any): any {
    return index;
  }

  private openCompletionModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindInstallCompletionComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;


    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }


    modalRef.componentInstance.status = 'Open';


    modalRef.componentInstance.selection_type = 'multipleSelect';

    modalRef.componentInstance.selectedInstallCompletion.subscribe((completion: any) => {
      if (Array.isArray(completion)) {

        if (completion.length > 0) {
          this.loadInstallationCompletionDetails(completion[0]);
        }
      } else {

        this.loadInstallationCompletionDetails(completion);
      }
      modalRef.close();
    });
  }



  // ========== SECTION 11: Data Loading Methods ==========
  loadCustomerDetails(customer: any) {
    // Header fields
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;

    // Auto-fill header fields (these are the ones user sees)
    this.model.branch_location = customer.branch || '';
    this.model.contact_person = customer.contact_person || '';
    this.model.mobile_number = customer.phone || '';
    this.model.email_id = customer.email || '';

    // Auto-fill customer_details tab
    this.model.customer_details.branch_location = customer.branch || '';
    this.model.customer_details.contact_person = customer.contact_person || '';
    this.model.customer_details.mobile_number = customer.phone || '';
    this.model.customer_details.email_id = customer.email || '';
  }

  loadInstallationCompletionDetails(completion: any) {
    console.log("Loading installation completion:", completion);

    if (!completion) return;


    this.model.installation_completion_id = completion.id;
    this.model.install_completion_number = completion.completion_num || '';
    this.model.completion_date = completion.completion_date || '';
    this.model.pre_installation_status = completion.pre_installation_status || '';
    this.model.invoice_no = completion.invoice_no || '';
    this.model.completion_num = completion.completion_num || '';
    // this.model.install_completion_number = completion.install_completion_number || '';

    if (completion.installation_assignment_num) {
      this.model.installation_assignment_num = completion.installation_assignment_num;
    }


    if (completion.customer) {
      this.model.customer = completion.customer;
      this.model.customer_id = completion.customer.id;
      this.model.customer_name = completion.customer.name || '';
    }
    console.log('Completion Customr', completion.customer)


    if (completion.contact_person) {
      this.model.contact_person = completion.contact_person;
    }
    // if (completion.mobile_num || completion.contact_person?.contact_number) {
    //   this.model.mobile_num = completion.mobile_num || completion.contact_person?.mobile;
    // }
    // if (completion.email_id) {
    //   this.model.email_id = completion.contact_person?.email_id || completion.email_id;
    // }
    const defaultContact = completion.customer?.contactPersons?.find(
      (p: any) => p.is_default === 1,
    ) || completion.customer?.contactPersons?.[0];

    if (completion.mobile_num || completion.contact_number || completion.customer?.mobile || defaultContact?.mobile) {
      this.model.mobile_num =
        completion.mobile_num ||
        completion.contact_number ||
        completion.customer?.mobile ||
        defaultContact?.mobile;
    }

    if (completion.email_id || completion.customer?.email || defaultContact?.email) {
      this.model.email_id =
        completion.email_id ||
        completion.customer?.email ||
        defaultContact?.email;
    }

    if (completion.installation_address) {
      this.model.installation_address = completion.installation_address;
      this.model.branch_location = completion.installation_address;
    }

    // Sales employee
    if (completion.sales_employee) {
      this.model.sales_employee_id = completion.sales_employee.id;
      this.model.sales_employee_name = completion.sales_employee.name || '';
    }

    // Installation dates
    if (completion.installation_start_date) {
      this.model.installation_start_date = completion.installation_start_date;
    }
    if (completion.installation_end_date) {
      this.model.installation_end_date = completion.installation_end_date;
    }
    console.log('completion items', completion.items)
    // If completion has items, you might want to load them
    if (completion.items && completion.items.length > 0) {
      this.loadCompletionItems(completion.items);
    }

    this.toastr.success('Installation completion loaded successfully', 'Success');
  }

  private loadCompletionItems(items: any[]) {

    this.model.equipment_info = [];

    items.forEach((item: any, index: number) => {
      console.log('Processing item with warranty:', item);

      const motorWarrantyStart = item.motor_warranty_period_start_date || '';
      const motorWarrantyEnd = item.motor_warranty_period_end_date || '';
      const otherPartsWarrantyStart = item.other_parts_warranty_period_start_date || '';
      const otherPartsWarrantyEnd = item.other_parts_warranty_period_end_date || '';

      const equipmentItem = {
        id: '',
        s_no: (index + 1).toString(),
        item_id: item.item_id || item.item?.item_id || item.id || '',
        item_no: item.item_no || item.item?.item_no || '',
        item_code: item.item_code || item.item?.item_code || '',
        item_name: item.item_name || item.name || item.description || '',
        description: item.description || item.item?.description || '',
        uom: item.uom_code || item.uom_name || item.item?.uom_code || '',
        so_qty: item.so_qty || '',
        qty: item.invoice_qty || '',
        installed_qty: item.installed_qty || '',
        remarks: item.remarks || '',
        is_deleted: false,
        motor_warranty_period_start_date: motorWarrantyStart || 'N/A',
        motor_warranty_period_end_date: motorWarrantyEnd || 'N/A',
        motor_warranty_type: item.motor_warranty_type || '',
        other_parts_warranty_period_start_date: otherPartsWarrantyStart || 'N/A',
        other_parts_warranty_period_end_date: otherPartsWarrantyEnd || 'N/A',
        other_parts_warranty_type: item.other_parts_warranty_type || '',
        warranty_days_remaining: 0,
        is_in_warranty: false,
        item_cost: item.warehouse_stocks?.item_cost || item.item_cost || 0,
        motor_spare_item_id: '',
        motor_spare_item_no: '',
        motor_spare_item_name: '',
        motor_spare_qty: 0,
        motor_spare_cost: 0,
        other_parts_spare_item_id: '',
        other_parts_spare_item_no: '',
        other_parts_spare_item_name: '',
        other_parts_spare_qty: 0,
        other_parts_spare_cost: 0,
        motor_spare_unit_cost: 0,
        other_parts_spare_unit_cost: 0,
        base_type:'Installation Completion',
        base_id: item.installation_completion_id,
        base_line_id: item.id,

      };

      this.model.equipment_info.push(equipmentItem);
      console.log('Equipment item with warranty:', equipmentItem);
    });


    this.checkWarrantyStatusForItems();


    this.addInput();
  }

  // addInput() {
  //   const allItemsHaveIds = this.model.equipment_info.every(item => item.item_no != '');
  //   if (allItemsHaveIds) {
  //     const nextSNo = this.model.equipment_info.length + 1;
  //     this.model.equipment_info.push(this.createEmptyItem(nextSNo.toString()));
  //   }
  //   this.model.equipment_info = [...this.model.equipment_info];
  // }

  //  private createEmptyItem(sNo: string) {
  //   return {
  //     id: '',
  //     s_no: sNo,
  //     item_no: '',
  //     item_code: '',
  //     description: '',
  //     item_name: '',
  //     uom: '',
  //     so_qty: '',
  //     invoice_qty: '',
  //     remarks: '',
  //     is_deleted: false,
  //     motor_spare_item_id: '',
  //     motor_spare_item_no: '',
  //     motor_spare_item_name: '',
  //     other_parts_spare_item_id: '',
  //     other_parts_spare_item_no: '',
  //     other_parts_spare_item_name: '',
  //   };
  // }


  onContractPeriodChange() {
  if (!this.model.equipment_info || this.model.equipment_info.length === 0) {
    return;
  }

  this.model.equipment_info.forEach((item: any) => {
    // skip the trailing blank row that hasn't been assigned an item yet
    if (item.item_no && item.item_no !== '') {
      item.motor_warranty_period_start_date = this.model.start_date || 'N/A';
      item.motor_warranty_period_end_date = this.model.end_date || 'N/A';
      item.other_parts_warranty_period_start_date = this.model.start_date || 'N/A';
      item.other_parts_warranty_period_end_date = this.model.end_date || 'N/A';
    }
  });

  // trigger change detection for the *ngFor since these are nested object mutations
  this.model.equipment_info = [...this.model.equipment_info];

  // optional: keep warranty_type flags (in/out of warranty) in sync too
  this.checkWarrantyStatusForItems();
}

  checkWarrantyStatusForItems() {
    if (!this.model.equipment_info || this.model.equipment_info.length === 0) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.model.equipment_info.forEach((item: any) => {
      if (!item.item_no || item.item_no === '') {
        return;
      }


      if (item.motor_warranty_period_end_date) {
        const motorEndDate = new Date(item.motor_warranty_period_end_date);
        motorEndDate.setHours(0, 0, 0, 0);
        item.motor_warranty_type = today <= motorEndDate ? '1' : '2';
      } else {
        item.motor_warranty_type = '2';
      }


      if (item.other_parts_warranty_period_end_date) {
        const partsEndDate = new Date(item.other_parts_warranty_period_end_date);
        partsEndDate.setHours(0, 0, 0, 0);
        item.other_parts_warranty_type = today <= partsEndDate ? '1' : '2';
      } else {
        item.other_parts_warranty_type = '2';
      }
    });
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



  // ==================== LOAD SERVICE MANAGER ====================
  loadServiceManagerDetails(employee: any) {
    this.model.internal_controls.assigned_service_manager = employee;
    this.model.internal_controls.assigned_service_manager_id = employee.id;
  }

  // ==================== LOAD SERVICE TECHNICIAN ====================
  loadServiceTechnicianDetails(employee: any) {
    this.model.internal_controls.assigned_service_technician = employee;
    this.model.internal_controls.assigned_service_technician_id = employee.id;
  }


  // ========== SECTION 12: UI & Event Handlers ==========
  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType);
    }
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-contract');
    this.isReadOnly = true;
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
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

  updateAttachments(updatedAttachments: any[]) {
    this.model.remarks_attachments.attachments_list = updatedAttachments;
  }

  // ========== SECTION 13: Calculation Methods ==========
  calculateTotalAmount() {
    const contractValue = parseFloat(this.model.commercial_payment.contract_value) || 0;
    const gstPercentage = parseFloat(this.model.commercial_payment.gst_percentage) || 0;
    const gstAmount = (contractValue * gstPercentage) / 100;
    this.model.commercial_payment.total_contract_amount = contractValue + gstAmount;
  }


  // ========== SECTION 14: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "service-contract", this.model.id, (updatedList) => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-contract", this.model.id, (updatedList) => { });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_contract", this.model.id, "service");
        break;
    }
  }

  // ========== SECTION 15: Navigation Methods ==========
  back() {
    this.tabService.back('service/service-contract', this.tabId);
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Service Contract";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-contract');
  }

  addNewRecord() {
    this.title = "Add Service Contract";
    this.iconButtonService.addNewRecord('service-contract', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.previousRecord(this.model.id, 'service-contract');
  }

  nextRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.nextRecord(this.model.id, 'service-contract');
  }

  firstRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.firstRecord('service-contract', this.model.id);
  }

  async lastRecord() {
    this.title = "View Service Contract";
    await this.iconButtonService.lastRecord(this.model.id, 'service-contract');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-contract');
  }

  async duplicateRecord() {
    this.title = "Add Service Contract";
    await this.iconButtonService.duplicateRecord('service-contract', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_contract');
  }
}