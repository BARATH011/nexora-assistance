import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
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
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';

@Component({
  selector: 'app-add-pre-install-check',
  templateUrl: './add-pre-install-check.component.html',
  styleUrls: ['./add-pre-install-check.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddPreInstallCheckComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  iconButtonConfig = [
    {
      name: 'Print',
      onclickevent: () => this.printRecord()
    },
    {
      name: 'Excel',
      onclickevent: () => this.excelRecord()
    },
    {
      name: 'PDF',
      onclickevent: () => this.viewReport()
    },
    {
      name: 'Find',
      onclickevent: () => this.findRecord()
    },
    {
      name: 'Add New',
      onclickevent: () => this.addNewRecord()
    },
    {
      name: 'First Record',
      onclickevent: () => this.firstRecord()
    },
    {
      name: 'Previous Record',
      onclickevent: () => this.previousRecord()
    },
    {
      name: 'Next Record',
      onclickevent: () => this.nextRecord()
    },
    {
      name: 'Last Record',
      onclickevent: () => this.lastRecord()
    },
    {
      name: 'Duplicate',
      onclickevent: () => this.duplicateRecord()
    },
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];

  inputValue: string = '';
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;

  fileUrl = DattaConfig.fileUrl;
  types = "pre_install_check";
  
 // ==================== MODEL & STATE ====================
model: any = {
  status: 'Open',
  branch: '',
  owner_id: null,
  owner: { last_name: '', first_name: '' },
  assignment_date: '',
  customer_id: '',
  assignment_num: '',
  customer_name: '',
  contact_person_name: '',
  contact_number: '',
  email_id: '',
  installation_address: '',
  planned_installation_date: '',
  priority: '',
  sales_employee_id: '',
  sales_employee_name: '',
  
  // Site Readiness Check List Tab - Object with key-value pairs
  site_readiness_checklist: {
    floor_leveled: null,
    adequate_space: null,
    ceiling_height: null,
    power_supply: null,
    power_point_location: null,
    ups_stabilizer: null
  },
 
  logistics_accessibility_checklist: {
    lift_available: null,
    staircase_access: null,
    entry_door_size: null,
    material_unloading: null,
    working_hours_restriction: null
  },
  

  inspection_details: {
    inspector_engineer_name: '',
    inspection_completed_date: '',
    customer_acknowledgement: null
  },
  

  attachments_list: []
};
  
  loading = false;
  returnUrl: string | undefined;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  
  errors: Array<string> = [];
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;
  btnName: any;
  is_disabled: boolean = false;
  
  // Lists
  customer_list: any = [];
  branch_list: any = [];
  contact_person_list: any = [];
  
  // User info
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};
  
  // Form
  preInstallCheckForm!: FormGroup;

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

  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    this.preInstallCheckForm = this.fb.group({
      inspection_completed_date: [''],
      branch: ['']
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }
  }

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

setupAddMode() {
  this.is_disabled = false;
  this.btnName = "Save";
  this.getNextItem();
  this.editMode = true;

  this.model = {
    status: 'Open',
    branch: this.default_branch_id,
    owner_id: this.login_user?.id,
    owner: this.login_user || { last_name: '', first_name: '' },
    assignment_date: this.current_date.toISOString().slice(0, 10),
    
    // Basic Information
    customer_id: '',
    assignment_num: '',
    customer_name: '',
    contact_person_name: '',
    contact_number: '',
    email_id: '',
    installation_address: '',
    planned_installation_date: '',
    priority: '',
    sales_employee_id: '',
    sales_employee_name: '',
    
    // Site Readiness Check List Tab
    site_readiness_checklist: {
      floor_leveled: null,
      adequate_space: null,
      ceiling_height: null,
      power_supply: null,
      power_point_location: null,
      ups_stabilizer: null
    },
    
    // Logistics & Accessibility Checklist Tab
    logistics_accessibility_checklist: {
      lift_available: null,
      staircase_access: null,
      entry_door_size: null,
      material_unloading: null,
      working_hours_restriction: null
    },
    
    // Inspection Details Tab
    inspection_details: {
      inspector_engineer_name: '',
      inspection_completed_date: this.current_date.toISOString().slice(0, 10),
      customer_acknowledgement: null
    },
    
    // Attachments
    attachments_list: []
  };
  
  this.contextMenuOptions = [];
  this.contextMainMenuOptions = [];
}

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }

  fetchAdditionalData() {
    // Add any additional data fetching if needed
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.branch_list = dataList?.userbranch_list;
        });
  }

  loadCustomerDetails(customer: any) {
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;
    this.model.installation_address = customer.address;
    this.model.contact_person = customer.contact_person || '';
    this.model.contact_number = customer.phone || '';
    this.model.email_id = customer.email || '';
  }

 openAddModal(type: string, index: any = ''): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    switch (type) {
      case 'customer':
        this.openCustomerModal(modalRef, modalOptions);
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


  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch, menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.installation_assignment_num = data.data;
          }
          else {
            this.model.installation_assignment_num = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
            return;
          }
        }
      );
  }

getItemData(item_id: any) {
  this.apiService.get('pre-install-check/' + item_id)
    .subscribe(data => {
      const responseData = data.data;
      
      // Map the response to match our model structure
      this.model = {
        ...responseData,
        
        // Ensure site_readiness_checklist exists
        site_readiness_checklist: responseData.site_readiness_checklist || {
          floor_leveled: responseData.floor_leveled !== undefined ? this.convertFromString(responseData.floor_leveled) : null,
          adequate_space: responseData.adequate_space !== undefined ? this.convertFromString(responseData.adequate_space) : null,
          ceiling_height: responseData.ceiling_height !== undefined ? this.convertFromString(responseData.ceiling_height) : null,
          power_supply: responseData.power_supply !== undefined ? this.convertFromString(responseData.power_supply) : null,
          power_point_location: responseData.power_point_location !== undefined ? this.convertFromString(responseData.power_point_location) : null,
          ups_stabilizer: responseData.ups_stabilizer !== undefined ? this.convertFromString(responseData.ups_stabilizer) : null
        },
        
        // Ensure logistics_accessibility_checklist exists
        logistics_accessibility_checklist: responseData.logistics_accessibility_checklist || {
          lift_available: responseData.lift_available !== undefined ? this.convertFromString(responseData.lift_available) : null,
          staircase_access: responseData.staircase_access !== undefined ? this.convertFromString(responseData.staircase_access) : null,
          entry_door_size: responseData.entry_door_size !== undefined ? this.convertFromString(responseData.entry_door_size) : null,
          material_unloading: responseData.material_unloading !== undefined ? this.convertFromString(responseData.material_unloading) : null,
          working_hours_restriction: responseData.working_hours_restriction !== undefined ? this.convertFromString(responseData.working_hours_restriction) : null
        },
        
        // Ensure inspection_details exists
        inspection_details: responseData.inspection_details || {
          inspector_engineer_name: responseData.inspector_engineer_name || '',
          inspection_completed_date: responseData.inspection_completed_date || '',
          customer_acknowledgement: responseData.customer_acknowledgement !== undefined ? this.convertFromString(responseData.customer_acknowledgement) : null
        }
      };
      
      // Remove old fields if they exist at root level
      delete this.model.floor_leveled;
      delete this.model.adequate_space;
      delete this.model.ceiling_height;
      delete this.model.power_supply;
      delete this.model.power_point_location;
      delete this.model.ups_stabilizer;
      delete this.model.lift_available;
      delete this.model.staircase_access;
      delete this.model.entry_door_size;
      delete this.model.material_unloading;
      delete this.model.working_hours_restriction;
      delete this.model.inspector_engineer_name;
      delete this.model.inspection_completed_date;
      delete this.model.customer_acknowledgement;
      
      this.initializeContextMenus();
    });
}


convertFromString(value: string): number {
  if (value === 'Yes' || value === '1') return 1;
  if (value === 'No' || value === '0') return 0;
  return null;
}

  // ==================== VALIDATION METHODS ====================
saveFormsubmit(f: NgForm) {
  let dataModel = this.model;
  let itemId = dataModel.id;

  if (!this.model.customer_id) {
    this.alertService.showAlert("Warning!", `Customer is required.`, "warning");
    return;
  }

  if (!this.model.assignment_num) {
    this.alertService.showAlert("Warning!", `Check List Num is required.`, "warning");
    return;
  }

  if (!this.model.assignment_date) {
    this.alertService.showAlert("Warning!", `Check List Date is required.`, "warning");
    return;
  }

  if (itemId == "" || itemId == undefined) {
    this.saveItem(dataModel);
  }
  else {
    this.updateItem(dataModel);
  }
}

  // ==================== RADIO BUTTON CHANGE HANDLERS ====================

onFloorLeveledChange(event: any) {
  const value = event.target.value;
  this.model.site_readiness_checklist.floor_leveled = this.convertToBoolean(value);
}

onAdequateSpaceChange(event: any) {
  const value = event.target.value;
  this.model.site_readiness_checklist.adequate_space = this.convertToBoolean(value);
}

onCeilingHeightChange(event: any) {
  const value = event.target.value;
  this.model.site_readiness_checklist.ceiling_height = this.convertToBoolean(value);
}

onPowerSupplyChange(event: any) {
  const value = event.target.value;
  this.model.site_readiness_checklist.power_supply = this.convertToBoolean(value);
}

onPowerPointLocationChange(event: any) {
  const value = event.target.value;
  this.model.site_readiness_checklist.power_point_location = this.convertToBoolean(value);
}

onUpsStabilizerChange(event: any) {
  const value = event.target.value;
  this.model.site_readiness_checklist.ups_stabilizer = this.convertToBoolean(value);
}

// Logistics & Accessibility Checklist
onLiftAvailableChange(event: any) {
  const value = event.target.value;
  this.model.logistics_accessibility_checklist.lift_available = this.convertToBoolean(value);
}

onStaircaseAccessChange(event: any) {
  const value = event.target.value;
  this.model.logistics_accessibility_checklist.staircase_access = this.convertToBoolean(value);
}

onEntryDoorSizeChange(event: any) {
  const value = event.target.value;
  this.model.logistics_accessibility_checklist.entry_door_size = this.convertToBoolean(value);
}

onMaterialUnloadingChange(event: any) {
  const value = event.target.value;
  this.model.logistics_accessibility_checklist.material_unloading = this.convertToBoolean(value);
}

onWorkingHoursRestrictionChange(event: any) {
  const value = event.target.value;
  this.model.logistics_accessibility_checklist.working_hours_restriction = this.convertToBoolean(value);
}

// Inspection Details
onCustomerAcknowledgementChange(event: any) {
  const value = event.target.value;
  this.model.inspection_details.customer_acknowledgement = this.convertToBoolean(value);
}

// ==================== UTILITY METHODS ====================
convertToBoolean(value: string): number {
  if (value === 'Yes') return 1;
  if (value === 'No') return 0;
  return null; // For 'NA' or empty
}

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('pre-install-check/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          this.toastr.error('Error saving pre-installation check', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;

    this.apiService.post('pre-install-check/update/' + itemId, model)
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
          console.error('Error updating pre-installation check:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  back() {
    this.tabService.back('service/pre-install-check', this.tabId);
  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('pre_install_check', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('pre_install_check', this.model);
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
    const item = data.item;
    
    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "pre-install-check", this.model.id, () => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "pre-install-check", this.model.id, (updatedList) => {
          // Handle updated list if needed
        });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("pre_install_check", this.model.id, "service");
        break;
    }
  }

  // Icon button methods
  findRecord() {
    this.title = "View Pre-Installation Check";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'pre-install-check');
  }

  addNewRecord() {
    this.title = "Add Pre-Installation Check";
    this.iconButtonService.addNewRecord('pre-install-check', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Pre-Installation Check";
    this.iconButtonService.previousRecord(this.model.id, 'pre-install-check');
  }

  nextRecord() {
    this.title = "View Pre-Installation Check";
    this.iconButtonService.nextRecord(this.model.id, 'pre-install-check');
  }

  firstRecord() {
    this.title = "View Pre-Installation Check";
    this.iconButtonService.firstRecord('pre-install-check', this.model.id);
  }

  async lastRecord() {
    this.title = "View Pre-Installation Check";
    await this.iconButtonService.lastRecord(this.model.id, 'pre-install-check');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'pre-install-check');
  }

  async duplicateRecord() {
    this.title = "Add Pre-Installation Check";
    await this.iconButtonService.duplicateRecord('pre-install-check', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'pre_install_check');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'pre-install-check');
    this.isReadOnly = true;
  }

  onKeyDown(event: KeyboardEvent, modelType: string) {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType)
    }
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}