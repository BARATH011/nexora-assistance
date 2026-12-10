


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
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindWoComponent } from 'src/app/production/workorder/find-wo/find-wo.component';
import { FindWipComponent } from 'src/app/production/wip/find-wip/find-wip.component';

@Component({
  selector: 'app-add-inspection',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-inspection.component.html',
  styleUrl: './add-inspection.component.scss',
  providers: [DecimalPipe]
})
export class AddInspectionComponent implements OnInit, OnChanges {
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
  types = "inspection";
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
  emptyRowsObserv: any[] = Array(5).fill(0);

  // Model structure
  model: any = {
    id: '',
    location_id: 1,
    status: 'Open',
    source_id: 'Production',
    inspection_stage_id: 'In-Process',
    document_no: '',
    document_date: new Date().toISOString().slice(0, 10),
    posting_date: new Date().toISOString().slice(0, 10),
    shift: 'Morning',
    item_code: '',
    item_name: '',
    operation_id: null,
    operation_name: '',
    items: [],
    inspectionEntries: [this.createNewInspectionEntry()],
    inspectionResults: [this.createNewInspectionResult()],
    observations: [this.createNewObservation()],
    serialBatchDetails: [this.createNewSerialBatchDetail()]
  };

  // Dropdown lists
  warehouse_list: any[] = [];
  location_list: any = [];
  source_list: any = [
    { id: 'Production', name: 'Production' },
    { id: 'Purchase', name: 'Purchase' },
    { id: 'Customer', name: 'Customer' }
  ];
  inspection_stage_list: any = [
    // { id: 'Incoming', name: 'Incoming' },
    { id: 'In-Process', name: 'In-Process' },
    { id: 'Final', name: 'Final' }
  ];
  shift_list: any = [
    { id: 'Morning', name: 'Morning' },
    { id: 'Afternoon', name: 'Afternoon' },
    { id: 'Night', name: 'Night' }
  ];
  department_list: any[] = [
    { id: 'DEPT01', code: 'DEPT01', name: 'Quality Control' },
    { id: 'DEPT02', code: 'DEPT02', name: 'Production' },
    { id: 'DEPT03', code: 'DEPT03', name: 'Logistics' }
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

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  id: any;
  searchOperationInput: any;
  parameterTypeList: any;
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
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('inspection');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('inspection');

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
    // this.title = "Add Inspection";
    this.btnName = "Save";
    this.editMode = true;
    this.model.document_date = this.current_date.toISOString().slice(0, 10);
    this.model.posting_date = this.current_date.toISOString().slice(0, 10);
    this.getNextItem();
  }

  setupEditMode(id: any) {
    // this.title = "Edit Inspection";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(id);
  }

  // Factory methods for creating new entries
  createNewInspectionEntry() {
    return {
      sample_qty: 0,
      produced_qty: 0,
      pending_qty: 0,
      inspection_qty: 0,
      from_whs: '',
      rej_whs: '',
      inspection_status: '',
      inspection_date: new Date().toISOString().slice(0, 10),
      inspection_start_time: '',
      inspection_end_time: '',
      acc_whs: '',
      accepted_qty: 0,
      nc_whs: '',
      nc_qty: 0,
      rework_whs: '',
      rework_qty: 0,
      store_acceptance: '',
      store_accpt_date: '',
      received_by: ''
    };
  }

  createNewInspectionResult() {
    return {
      type: 'Defect',
      reason_type: '',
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
      debitnote_rate: 0,
      notes: ''
    };
  }

  createNewObservation() {
    return {
      param_type: 'Dimensional',
      parameter: '',
      specification: '',
      process_char: '',
      process_spec: '',
      ok_status: true,
      normal_value: 0,
      min_value: 0,
      max_value: 0,
      freq_type: 'Hourly',
      freq_value: 0,
      sample_qty: 0,
      inspected_by_code: '',
      inspected_by_name: '',
      instrument_name: '',
      full_inspection: false,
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

  createNewSerialBatchDetail() {
    return {
      selected_value: '',
      serial_batch_no: '',
      balance_qty: 0,
      inspection_qty: 0,
      accepted: false,
      rework: false,
      rejected: false,
      nc: false,
      accepted_qty: 0,
      rejected_qty: 0,
      rework_qty: 0,
      nc_qty: 0,
      remarks: ''
    };
  }

  // Add new row methods
  addInspectionEntry() {
    this.model.inspectionEntries.push(this.createNewInspectionEntry());
    this.cdr.detectChanges();
  }

  addInspectionResult() {
    this.model.inspectionResults.push(this.createNewInspectionResult());
    this.cdr.detectChanges();
  }

  addObservation() {
    this.model.observations.push(this.createNewObservation());
    this.cdr.detectChanges();
  }

  addSerialBatchDetail() {
    this.model.serialBatchDetails.push(this.createNewSerialBatchDetail());
    this.cdr.detectChanges();
  }

  // Remove row methods
  removeInspectionEntry(index: number) {
    if (this.model.inspectionEntries.length > 1) {
      this.model.inspectionEntries.splice(index, 1);
    }
  }

  removeInspectionResult(index: number) {
    if (this.model.inspectionResults.length > 1) {
      this.model.inspectionResults.splice(index, 1);
    }
  }

  removeObservation(index: number) {
    if (this.model.observations.length > 1) {
      this.model.observations.splice(index, 1);
    }
  }

  removeSerialBatchDetail(index: number) {
    if (this.model.serialBatchDetails.length > 1) {
      this.model.serialBatchDetails.splice(index, 1);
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
          this.warehouse_list = dataList?.warehouse_list || [];
          this.location_list = dataList?.location_list || [];
          this.parameterTypeList = dataList?.parameter_type_list || [];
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
    this.apiService.get('inspection/' + item_id)
      .subscribe({
        next: (data) => {
          this.model = data.data;
          this.is_disabled = this.model.status !== "Open";

          // Ensure all arrays have at least one entry
          if (!this.model.inspectionEntries || this.model.inspectionEntries.length === 0) {
            this.model.inspectionEntries = [this.createNewInspectionEntry()];
          }
          if (!this.model.inspectionResults || this.model.inspectionResults.length === 0) {
            this.model.inspectionResults = [this.createNewInspectionResult()];
          }
          if (!this.model.observations || this.model.observations.length === 0) {
            this.model.observations = [this.createNewObservation()];
          }
          if (!this.model.serialBatchDetails || this.model.serialBatchDetails.length === 0) {
            this.model.serialBatchDetails = [this.createNewSerialBatchDetail()];
          }
        },
        error: (error) => {
          console.error('Error fetching inspection data:', error);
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

    if (!this.model.operation_id) {
      this.errors.push("Operation is required");
    }

    if (this.errors.length > 0) {
      this.alertService.showAlert("Validation Error", this.errors.join("<br>"), "error");
      return false;
    }

    return true;
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('inspection/add', model)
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
          console.error('Error saving inspection:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;
    this.apiService.post('inspection/update/' + itemId, model)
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
          console.error('Error updating inspection:', error);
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

        this.model.item_code = item.item_no;
        this.model.item_name = item.name;
        modalRef.close();
      });
    }
    else if (type === 'operations') {
      const modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = '';

      modalRef.componentInstance.selectedWarehouse.subscribe((operation: any) => {
        console.log("operation selected", operation);

        this.model.operation_id = operation.id;
        this.model.operation_name = operation.item_name;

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

    else if (type == "wip") {
      //alert(1)
      const modalRef = this.mService.open(FindWipComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      // modalRef.componentInstance.item_listed = '';//this.model.operation_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        this.model.wip = item;
        this.model.wip_id = item.id;
        modalRef.close();
      });
    }
    else if (type == "workorder") {
      //alert(1)
      const modalRef = this.mService.open(FindWoComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      modalRef.componentInstance.item_listed = '';//this.model.operation_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        this.model.workorder = item;
        this.model.wo_id = item.id;
        let WODate = item.WODate.slice(0, 10);
        this.model.wo_date = WODate;
        this.model.product_id = item.product_id;
        this.model.product_code = item.product_code;
        this.model.product_name = item.product_name;
        //alert(this.model.wo_id)
        //
        // const woId = this.model.wo_id || 0;
        // const operationId = this.model.operation_id || 0;
        //   this.getWOItemData(woId, operationId);


        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }
    else if (type == "received_by" || type == "prefered_by" || type == "inspected_by" || type == "prefered_by") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (type == "received_by") {
          this.model.receivedBy = item;
          this.model.received_by = item.id;
        }
        else if (type == "prefered_by") {
          this.model.preferedBy = item;
          this.model.prefered_by = item.id;
        }
        else if (type == "inspected_by") {
          this.model.inspectedBy = item;
          this.model.inspected_by = item.id;
        }
        else if (type == "verified_by") {
          this.model.verifiedBy = item;
          this.model.verified_by = item.id;
        }

        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }

  }

  // Navigation and context menu methods
  back() {
    this.tabService.back('inspection', this.tabId);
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
        this.modalService.cancelEntry(this, "inspection", this.model.id);
        break;
      case 'close':
        this.modalService.closeEntry(this, "inspection", this.model.id);
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("inspection", this.model.id, "quality");
        break;
    }
  }

  // Icon button handlers
  findRecord() {
    this.title = "View Inspection";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'inspection');
  }

  addNewRecord() {
    this.title = "Add Inspection";
    this.iconButtonService.addNewRecord('inspection', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Inspection";
    this.iconButtonService.previousRecord(this.model.id, 'inspection');
  }

  nextRecord() {
    this.title = "View Inspection";
    this.iconButtonService.nextRecord(this.model.id, 'inspection');
  }

  firstRecord() {
    this.title = "View Inspection";
    this.iconButtonService.firstRecord('inspection', this.model.id);
  }

  lastRecord() {
    this.title = "View Inspection";
    this.iconButtonService.lastRecord(this.model.id, 'inspection');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'inspection');
  }

  duplicateRecord() {
    this.title = "Add Inspection";
    this.iconButtonService.duplicateRecord('inspection', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'inspection');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'inspections');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'inspection');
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
    const document_type = 'Inspections';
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