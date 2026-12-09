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
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';

@Component({
  selector: 'app-add-inward-inspection',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-inward-inspection.component.html',
  styleUrl: './add-inward-inspection.component.scss',
  providers: [DecimalPipe]
})
export class AddInwardInspectionComponent implements OnInit, OnChanges {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  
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

  isReadOnly: boolean = true;
  print_flg: boolean;
  is_disabled: boolean = false;
  private subscription: Subscription;
  fileUrl = DattaConfig.fileUrl;
  types = "inward-inspection";
  loading = false;
  returnUrl: string | undefined;
  // @Input() itemId: any = '';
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

  // Model structure
  model: any = {
    status: 'Open',
    document_no: '',
    document_date: new Date().toISOString().slice(0, 10),
    posting_date: new Date().toISOString().slice(0, 10),
    inspection_date: new Date().toISOString().slice(0, 10),
    grn_date: new Date().toISOString().slice(0, 10),
    grn_no: '', 
    stores_accp_date: new Date().toISOString().slice(0, 10),
    type: '',
    inspection_status: '',
    stores_acceptance: false,
    items: [this.createNewItem()],
    serialBatchDetails: [this.createNewSerialBatchDetail()],
    observations: [this.createNewObservation()],
    inspectionResults: [this.createNewInspectionResult()],
    itemInspections: [this.createNewItemInspection()],
    debitNoteBreakups: [this.createNewDebitNoteBreakup()],
    inspection_remarks: '',
    disposal_action: '',
    reviewed_by: '',
    inspected_by: '',
    reason_for_pending: '',
    reviewersList: [
      { id: '1', name: 'Quality Manager' },
      { id: '2', name: 'Production Head' },
      { id: '3', name: 'Store Incharge' }
    ],
    inspectorsList: [
      { id: '1', name: 'Quality Inspector 1' },
      { id: '2', name: 'Quality Inspector 2' },
      { id: '3', name: 'Quality Inspector 3' }
    ]
  };

  // Dropdown lists
  location_list: any = [];
  type_list: any = [
    { id: 'Purchase', name: 'Purchase' },
    { id: 'Customer', name: 'Customer' },
    { id: 'Production', name: 'Production' }
  ];
  rework_type_list: any = [
    { id: 'Regular', name: 'Regular' },
    { id: 'Rework', name: 'Rework' }
  ];
  inspection_status_list: any = [
    { id: 'Pending', name: 'Pending' },
    { id: 'In Progress', name: 'In Progress' },
    { id: 'Completed', name: 'Completed' }
  ];
  param_type_list: any = [
    { id: 'Dimensional', name: 'Dimensional' },
    { id: 'Visual', name: 'Visual' },
    { id: 'Functional', name: 'Functional' }
  ];
  freq_type_list: any = [
    { id: 'Hourly', name: 'Hourly' },
    { id: 'Daily', name: 'Daily' },
    { id: 'Weekly', name: 'Weekly' }
  ];
  disposition_list: any = [
    { id: 'Rework', name: 'Rework' },
    { id: 'Scrap', name: 'Scrap' },
    { id: 'Use As Is', name: 'Use As Is' }
  ];
  risk_level_list: any = [
    { id: 'Low', name: 'Low' },
    { id: 'Medium', name: 'Medium' },
    { id: 'High', name: 'High' }
  ];

 @Input('tabId') tabId!: number;
  @Input() state: any;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
   @Input() itemId: any = { id: '' };
  id: any;
  searchOperationInput: any;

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
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('inward-inspection');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('inward-inspection');
    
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
    // this.title = "Add Inward Inspection";
    this.btnName = "Save";
    this.editMode = true;
    this.model.document_date = this.current_date.toISOString().slice(0, 10);
    this.model.posting_date = this.current_date.toISOString().slice(0, 10);
    this.getNextItem();
  }

  setupEditMode(id: any) {
    // this.title = "Edit Inward Inspection";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(id);
  }

  // Factory methods for creating new entries
  createNewItem() {
    return {
      // Identification
      item_code: '',
      item_name: '',
      new_item_code: '',
      new_item_name: '',
      bar_code: '',
      fg_code: '',
      
      // Basic Information
      item_cost: 0,
      invnt_uom: '',
      purchase_uom: '',
      baseline: '',
      stock_item: false,
      item_spec: '',
      combo: '',
      long_desc: '',
      make: '',
      specification: '',
      design: '',
      yarn_fabric_color: '',
      
      // Process Information
      oper_code: '',
      oper_name: '',
      wo_no: '',
      close_work_order: false,
      sub_process_code: '',
      sub_process_name: '',
      sub_process_seq: '',
      sequence: '',
      no_of_operations: 0,
      
      // Batch/Lot Information
      batch_no: '',
      heat_lot_no: '',
      cut_bundle_no: '',
      
      // Component Information
      comp_code: '',
      comp_name: '',
      drawing_no: '',
      revision_no: '',
      
      // Purchase Information
      po_remarks: '',
      price: 0,
      po_no: '',
      po_entry: '',
      
      // GRN Information
      grn: '',
      grn_quantity: 0,
      pending_quantity: 0,
      conversion_factor: 0,
      
      // Inspection Information
      inspection_quantity: 0,
      excess_qty: 0,
      cpn_no: '',
      cpn_entry: '',
      insp_plan: '',
      general_special: '',
      sample_quantity: 0,
      rejection_norms: '',
      reduced: false,
      
      // Warehouse Information
      from_warehouse: '',
      from_whs_bin: '',
      accept_quantity: 0,
      accept_whs: '',
      acc_whs_bin: '',
      rework_quantity: 0,
      in_house_rvw: false,
      rework_whs: '',
      rew_whs_bin: '',
      rejected_qty: 0,
      reject_whs: '',
      rej_whs_bin: '',
      re_open_qty: 0,
      material_rej_qty: 0,
      machine_rej_qty: 0,
      nc_quantity: 0,
      nc_whs: '',
      nc_whs_bin: '',
      
      // Documentation
      insp_rep_recvd: false,
      insp_rep_no: '',
      insp_rep_dt: '',
      test_cert_recvd: false,
      test_cert_no: '',
      test_cert_dt: '',
      corr_act_recvd: false,
      corr_act_no: '',
      corr_act_dt: '',
      
      // Financial
      dc_no: '',
      dc_dt: '',
      invoice_no: '',
      invoice_dt: '',
      
      // Additional
      prj_code: '',
      remarks: '',
      wog: '',
      st_ref_no: '',
      grn_ref: '',
      internal_order_no: ''
    };
  }

  createNewSerialBatchDetail() {
    return {
      unique_id: '',
      selected: false,
      item_code: '',
      item_name: '',
      system_serial: '',
      serial_batch_no: '',
      mfg_date: '',
      expiration_date: '',
      item_spec: '',
      combo: '',
      design: '',
      balance_qty: 0,
      receipt_qty: 0,
      excess_qty: 0,
      accepted_qty: 0,
      rejected_qty: 0,
      rework_qty: 0,
      in_house_rework_qty: 0,
      nc_qty: 0,
      weight: 0,
      points: 0,
      risk_level: 'Low',
      status: 'Pending',
      notes: '',
      wo_no: ''
    };
  }

  createNewObservation() {
    return {
      unique_id: '',
      param_type: 'Dimensional',
      parameter: '',
      specification: '',
      process_char: '',
      process_spec: '',
      ok_status: false,
      normal_value: 0,
      max_value: 0,
      min_value: 0,
      freq_type: 'Hourly',
      freq_value: 1,
      sample_qty: 1,
      rejection_norms: '',
      inspected_by: '',
      inspected_by_name: '',
      instrument_code: '',
      instrument_name: '',
      full_inspection: false,
      qty_in_range: 0,
      qty_below_range: 0,
      qty_above_range: 0,
      visual_ok_qty: 0,
      visual_not_ok_qty: 0,
      observ1: '',
      observ2: '',
      observ3: '',
      observ4: '',
      observ5: '',
      observ6: '',
      observ7: '',
      observ8: '',
      observ9: '',
      observ10: ''
    };
  }

  createNewInspectionResult() {
    return {
      unique_id: '',
      details: '',
      reason_code: '',
      reason_desc: '',
      disposition: 'Rework',
      quantity: 0,
      supplier_code: '',
      supplier_name: '',
      oper_code: '',
      oper_name: '',
      dept: '',
      material_cost: 0,
      processing_cost: 0,
      inspection_cost: 0,
      extra_cost: 0,
      fine_amount: 0,
      freight_cost: 0,
      debitnote_rate: 0,
      debitnote_value: 0,
      notes: ''
    };
  }

  createNewItemInspection() {
    return {
      unique_id: '',
      reason_code: '',
      reason_desc: '',
      batch_no: '',
      roll_no: '',
      mtr_position: '',
      risk_level: 'Low',
      notes: ''
    };
  }

  createNewDebitNoteBreakup() {
    return {
      oper_code: '',
      oper_name: '',
      sequence: 0,
      material_cost: 0,
      process_cost: 0,
      inspection_cost: 0,
      extra_cost: 0,
      fine_amount: 0,
      freight_cost: 0,
      debitnote_rate: 0,
      debitnote_value: 0,
      notes: ''
    };
  }

  // Add new row methods
  addItem() {
    this.model.items.push(this.createNewItem());
    this.cdr.detectChanges();
  }

  addSerialBatchDetail() {
    this.model.serialBatchDetails.push(this.createNewSerialBatchDetail());
    this.cdr.detectChanges();
  }

  addObservation() {
    this.model.observations.push(this.createNewObservation());
    this.cdr.detectChanges();
  }

  addInspectionResult() {
    this.model.inspectionResults.push(this.createNewInspectionResult());
    this.cdr.detectChanges();
  }

  addItemInspection() {
    this.model.itemInspections.push(this.createNewItemInspection());
    this.cdr.detectChanges();
  }

  addDebitNoteBreakup() {
    this.model.debitNoteBreakups.push(this.createNewDebitNoteBreakup());
    this.cdr.detectChanges();
  }

  // Remove row methods
  removeItem(index: number) {
    if (this.model.items.length > 1) {
      this.model.items.splice(index, 1);
    }
  }

  removeSerialBatchDetail(index: number) {
    if (this.model.serialBatchDetails.length > 1) {
      this.model.serialBatchDetails.splice(index, 1);
    }
  }

  removeObservation(index: number) {
    if (this.model.observations.length > 1) {
      this.model.observations.splice(index, 1);
    }
  }

  removeInspectionResult(index: number) {
    if (this.model.inspectionResults.length > 1) {
      this.model.inspectionResults.splice(index, 1);
    }
  }

  removeItemInspection(index: number) {
    if (this.model.itemInspections.length > 1) {
      this.model.itemInspections.splice(index, 1);
    }
  }

  removeDebitNoteBreakup(index: number) {
    if (this.model.debitNoteBreakups.length > 1) {
      this.model.debitNoteBreakups.splice(index, 1);
    }
  }

  trackByFn(index: number, item: any): number {
    return index;
  }

  cancel() {
    this.back();
  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe({
        next: (data) => {
          const dataList = data.data;
          this.location_list = dataList?.location_list || [];
        },
        error: (error) => {
          console.error('Error fetching dropdown data:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  getItemData(item_id: any) {
    this.loadingService.show();
    this.apiService.get('inward-inspection/' + item_id)
      .subscribe({
        next: (data) => {
          this.model = data.data;
          this.is_disabled = this.model.status !== "Open";
          
          // Ensure all arrays have at least one entry
          if (!this.model.items || this.model.items.length === 0) {
            this.model.items = [this.createNewItem()];
          }
          if (!this.model.serialBatchDetails || this.model.serialBatchDetails.length === 0) {
            this.model.serialBatchDetails = [this.createNewSerialBatchDetail()];
          }
          if (!this.model.observations || this.model.observations.length === 0) {
            this.model.observations = [this.createNewObservation()];
          }
          if (!this.model.inspectionResults || this.model.inspectionResults.length === 0) {
            this.model.inspectionResults = [this.createNewInspectionResult()];
          }
          if (!this.model.itemInspections || this.model.itemInspections.length === 0) {
            this.model.itemInspections = [this.createNewItemInspection()];
          }
          if (!this.model.debitNoteBreakups || this.model.debitNoteBreakups.length === 0) {
            this.model.debitNoteBreakups = [this.createNewDebitNoteBreakup()];
          }
        },
        error: (error) => {
          console.error('Error fetching inward inspection data:', error);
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
    
    if (!this.model.type) {
      this.errors.push("Inspection type is required");
    }
    
    if (!this.model.grn_no) {
      this.errors.push("GRN number is required");
    }
    
    if (this.errors.length > 0) {
      this.alertService.showAlert("Validation Error", this.errors.join("<br>"), "error");
      return false;
    }
    
    return true;
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('inward-inspection/add', model)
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
          console.error('Error saving inward inspection:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;
    this.apiService.post('inward-inspection/update/' + itemId, model)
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
          console.error('Error updating inward inspection:', error);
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
      keyboard: false,
      size: 'lg'
    };

    if (type === 'items') {
      const modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = 1;
      
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("selectedItem", item);
        
        if (index !== undefined && this.model.items[index]) {
          this.model.items[index].item_code = item.item_no;
          this.model.items[index].item_name = item.name;
        }
        modalRef.close();
      });
    }
    else if (type === 'item') {
      const modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = 1;
      
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("selectedItem", item);
        
        if (index !== undefined && this.model.items[index]) {
          this.model.items[index].new_item_code = item.item_no;
          this.model.items[index]. new_item_name = item.name;
        }
        modalRef.close();
      });
    }
    else if (type === 'operations') {
      const modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = '';
      
      modalRef.componentInstance.selectedWarehouse.subscribe((operation: any) => {
        console.log("operation selected", operation);
        
        if (index !== undefined && this.model.items[index]) {
          this.model.items[index].oper_code = operation.code;
          this.model.items[index].oper_name = operation.name;
        }
        modalRef.close();
      });
    }
    else if (type === "supplier") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "supplier_vendor";
      
      modalRef.componentInstance.selectedWarehouse.subscribe((supplier: any) => {
        if (index !== undefined && this.model.inspectionResults[index]) {
          this.model.inspectionResults[index].supplier_code = supplier.code;
          this.model.inspectionResults[index].supplier_name = supplier.name;
        }
        modalRef.close();
      });
    }
  }

  // Navigation and context menu methods
  back() {
    this.tabService.back('inward-inspection', this.tabId);
  }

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
        this.modalService.cancelEntry(this, "inward-inspection", this.model.id);
        break;
      case 'close':
        this.modalService.closeEntry(this, "inward-inspection", this.model.id);
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("inward-inspection", this.model.id, "quality");
        break;
    }
  }

  // Icon button handlers
  findRecord() {
    this.title = "View Inward Inspection";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'inward-inspection');
  }

  addNewRecord() {
    this.title = "Add Inward Inspection";
    this.iconButtonService.addNewRecord('inward-inspection', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Inward Inspection";
    this.iconButtonService.previousRecord(this.model.id, 'inward-inspection');
  }

  nextRecord() {
    this.title = "View Inward Inspection";
    this.iconButtonService.nextRecord(this.model.id, 'inward-inspection');
  }

  firstRecord() {
    this.title = "View Inward Inspection";
    this.iconButtonService.firstRecord('inward-inspection', this.model.id);
  }

  lastRecord() {
    this.title = "View Inward Inspection";
    this.iconButtonService.lastRecord(this.model.id, 'inward-inspection');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'inward-inspection');
  }

  duplicateRecord() {
    this.title = "Add Inward Inspection";
    this.iconButtonService.duplicateRecord('inward-inspection', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'inward-inspections');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'inward-inspections');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'inward-inspection');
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
    const document_type = 'Inward Inspections';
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