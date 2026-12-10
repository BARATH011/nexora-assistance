

import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AlertService } from 'src/app/_services/alert.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';

@Component({
  selector: 'app-add-control-plan',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-control-plan.component.html',
  styleUrl: './add-control-plan.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddControlPlanComponent implements OnInit, OnChanges {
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

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  is_disabled: boolean = false;
  private subscription: Subscription;
  fileUrl = DattaConfig.fileUrl;
  types = "controlplan";
  // title: string = "Add Control Plan";
  prepared_by: any;
  approved_by: any;
  sales_emp_list: any;
  model: any = {
    status: 'Open',
    location_id: null,
    item_group: null,
    item_code: '',
    item_name: '',
    process_sheet_no: null,
    customer: '',
    our_assy_ref_no: "",
    contact_person: '',
    supplier_plant_approval: 'No',
    cust_engg_approval: 'No',
    cust_quality_approval: 'No',
    other_approval: 'No',
    cust_requirement: '',
    document_no: '',
    primary: false,
    document_date: new Date().toISOString().slice(0, 10),
    plan_type: '',
    revision_no: null,
    revision_date: '',
    supplier_id: null,
     supplier: null,
    customer_assy_ref_no: "",
    phone: '',
    approval_date1: '',
    approval_date2: '',
    approval_date3: '',
    approval_date4: '',
    core_team: '',
    active: true,
    prepared_by: null,
    approved_by: null,
    remarks: '',
    parameters: [{
      operation_id: null,
      operation_desc: '',
      sequence: null,
      param_type: '',
      product_char: '',
      specifications: '',
      process_char: '',
      process_spec: '',
      first_article_qc: false,
      line_qc: false,
      in_process_qc: false,
      final_inward_qc: false,
      machine_setup: false,
      dimension_entry: false,
      mandatory: false,
      inspection_plan: '',
      unit: '',
      instrument_type: '',
      instrument_item: '',
      instrument_name: '',
      serial_no: '',
      ok_not_ok: false,
      normal_value: '',
      max_value: '',
      min_value: '',
      control_method: '',
      freq_type: '',
      freq_value: '',
      sample_qty: null,
      machine_no: '',
      reaction_plan: '',
      corr_action: '',
      reference_std: '',
      accepted_std: '',
      material_std: '',
      other_specification: ''
    }],
    sampling_tables: [{
      lot_size_from: '',
      lot_size_to: '',
      sample_quantity: null,
      rejection_name: '',
      notes: ''
    }]
  };

  @ViewChild('f') ngForm: NgForm;
  loading = false;
  returnUrl: string | undefined;
  @Input() itemId: any = '';
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  errors: Array<string> = [];
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  btnName: string = "Save";
  searchIconActive: boolean;
  current_date = new Date();
  emptyRows: any[] = Array(5).fill(0);
  
  // Dropdown lists
  location_list: any = [];
  item_group_list: any = [];
  plan_type_list: any = [
    { id: 'Type 1', name: 'Type 1' },
    { id: 'Type 2', name: 'Type 2' },
    { id: 'Type 3', name: 'Type 3' }
  ];
  yes_no_list: any = [
    { id: 'Yes', name: 'Yes' },
    { id: 'No', name: 'No' }
  ];
  prepared_by_list: any = [];
  approved_by_list: any = [];
  param_type_list: any = [
    { id: 'Dimensional', name: 'Dimensional' },
    { id: 'Visual', name: 'Visual' },
    { id: 'Functional', name: 'Functional' },
    { id: 'Material', name: 'Material' }
  ];
  freq_type_list: any = [
    { id: 'Hourly', name: 'Hourly' },
    { id: 'Daily', name: 'Daily' },
    { id: 'Weekly', name: 'Weekly' },
    { id: 'Per Batch', name: 'Per Batch' },
    { id: 'Per Lot', name: 'Per Lot' }
  ];
  inspection_plan_list: any = [
    { id: 'Plan 1', name: 'Plan 1' },
    { id: 'Plan 2', name: 'Plan 2' },
    { id: 'Plan 3', name: 'Plan 3' }
  ];
  instrument_type_list: any = [
    { id: 'Type A', name: 'Type A' },
    { id: 'Type B', name: 'Type B' },
    { id: 'Type C', name: 'Type C' }
  ];

  id: any;

  @Input('tabId') tabId!: number;
  @Input() state: any;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;



  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private decimalPipe: DecimalPipe,
    private tabService: TabService,
    private contextMenuService: ContextmenuService,
    private iconButtonService: IconButtonService,
    private alertService: AlertService,
    private loadingService: LoadingService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('controlplan');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('controlplan');
    
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
        console.log('Received model data in parent:', this.model);
      }
    });

    this.route.params.subscribe(params => {
      this.id = params['id'] || '';
      this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
    });

    this.getDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
    }
  }

  setupAddMode() {
    this.title = "Add Control Plan";
    this.btnName = "Save";
    this.editMode = true;
    this.model.document_date = this.current_date.toISOString().slice(0, 10);
    this.getNextItem();
  }

  setupEditMode(id: any) {
    this.title = "Edit Control Plan";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(id);
  }

  addParameter() {
    this.model.parameters.push({
      operation_id: '',
      operation_desc: '',
      sequence: '',
      param_type: '',
      product_char: '',
      specifications: '',
      process_char: '',
      process_spec: '',
      first_article_qc: false,
      line_qc: false,
      in_process_qc: false,
      final_inward_qc: false,
      machine_setup: false,
      dimension_entry: false,
      mandatory: false,
      inspection_plan: '',
      unit: '',
      instrument_type: '',
      instrument_item: '',
      instrument_name: '',
      serial_no: '',
      ok_not_ok: false,
      normal_value: '',
      max_value: '',
      min_value: '',
      control_method: '',
      freq_type: '',
      freq_value: '',
      sample_qty: '',
      machine_no: '',
      reaction_plan: '',
      corr_action: '',
      reference_std: '',
      accepted_std: '',
      material_std: '',
      other_specification: ''
    });
  }

  addSamplingTable() {
    this.model.sampling_tables.push({
      lot_size_from: '',
      lot_size_to: '',
      sample_quantity: '',
      rejection_name: '',
      notes: ''
    });
  }

  cancel() {
    this.back();
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          const dataList = data.data;
          this.location_list = dataList?.location_list || [];
          this.item_group_list = dataList?.item_group_list || [];
          this.prepared_by_list = dataList?.employee_list || [];
          this.approved_by_list = dataList?.employee_list || [];
          this.prepared_by_list = dataList?.employee_list || [];
        this.approved_by_list = dataList?.employee_list || [];
           this.sales_emp_list = dataList?.sales_emp_list || [];
             this.item_group_list = dataList?.item_groups_list || [];
        });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('controlplan/' + item_id)
      .subscribe({
        next: (data) => {
          this.model = data.data;
          this.is_disabled = this.model.status !== "Open";
        },
        error: (error) => {
          console.error('Error fetching control plan:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data) {
            this.model.document_no = data.data;
          } else {
            this.model.document_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
          }
        }
      );
  }

  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel);
    let itemId = dataModel.id;

    // Validate required fields
    if (!this.validateForm()) {
      return;
    }

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  validateForm(): boolean {
    this.errors = [];
    
    if (!this.model.document_no) {
      this.errors.push("Document number is required");
    }
    
    if (!this.model.item_code) {
      this.errors.push("Item code is required");
    }
    
    if (!this.model.item_name) {
      this.errors.push("Item name is required");
    }
    
    if (this.errors.length > 0) {
      this.alertService.showAlert("Validation Error", this.errors.join("<br>"), "error");
      return false;
    }
    
    return true;
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('controlplan/add', model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error saving control plan:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;
    this.apiService.post('controlplan/update/' + itemId, model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating control plan:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  onKeyDown(event: KeyboardEvent, type: string, index?: number) {
    if (event.key === 'Enter') {
      this.openAddModal(type, index);
    }
  }

  openAddModal(type: string, index?: number) {
     let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    if (type === 'items') {
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 1; 
    
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.model.item_code = item.item_no;
      this.model.item_name = item.name;
    
      modalRef.close();
    });
  }

   else if (type === "supplier") {
    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = "supplier_vendor";
    
    modalRef.componentInstance.selectedWarehouse.subscribe((supplier: any) => {
      this.model.supplier_id = supplier.id;
        this.model.supplier = supplier;
      modalRef.close();
    });
  }
    console.log(`Opening modal for ${type} at index ${index}`);
  }

  back() {
    this.tabService.back('controlplan', this.tabId);
  }

  // Context menu and icon button handlers
  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action
        break;
      case 'cancel':
        this.modalService.cancelEntry(this, "controlplan", this.model.id);
        break;
      case 'close':
        this.modalService.closeEntry(this, "controlplan", this.model.id);
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("control_plan", this.model.id, "quality");
        break;
    }
  }

  findRecord() {
    this.title = "View Control Plan";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'controlplan');
  }

  addNewRecord() {
    this.title = "Add Control Plan";
    this.iconButtonService.addNewRecord('controlplan', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Control Plan";
    this.iconButtonService.previousRecord(this.model.id, 'controlplan');
  }

  nextRecord() {
    this.title = "View Control Plan";
    this.iconButtonService.nextRecord(this.model.id, 'controlplan');
  }

  firstRecord() {
    this.title = "View Control Plan";
    this.iconButtonService.firstRecord('controlplan', this.model.id);
  }

  lastRecord() {
    this.title = "View Control Plan";
    this.iconButtonService.lastRecord(this.model.id, 'controlplan');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'controlplan');
  }

  duplicateRecord() {
    this.title = "Add Control Plan";
    this.iconButtonService.duplicateRecord('controlplan', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'controlplan');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'control_plans');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'controlplan');
    this.isReadOnly = true;
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }

  preventNegative(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

  viewApprovals(document_id) {
    const document_type = 'Control Plans';
    this.modalService.viewApprovals(document_id, document_type);
  }

  getAuthorizerName() {
    return this.model.approvedBy?.map((item) => item.authorizer_name).join(',<br>') || '';
  }

  getStageName() {
    const uniqueStageNames = [
      ...new Set(
        (this.model?.approvedBy || [])
          .filter((item) => item.status === "Approved")
          .map((item) => item.stage_name)
      ),
    ];
    return uniqueStageNames.join(',<br>');
  }
}