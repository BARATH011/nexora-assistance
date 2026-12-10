
import { Component, ElementRef, Input, ViewChild, ViewChildren, QueryList, SimpleChanges } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { TabService } from 'src/app/_services/tab.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe } from '@angular/common';
import { AlertService } from 'src/app/_services/alert.service';
import { NgForm } from '@angular/forms';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindComponentRoutingComponent } from '../find-component-routing/find-component-routing.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { LocationComponent } from 'src/app/masters/location/location.component';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { UsersService } from 'src/app/_services/users.service';
import { DattaConfig } from 'src/app/app-config';
import { FindWoComponent } from 'src/app/production/workorder/find-wo/find-wo.component';
  import { UserAccessService } from 'src/app/_services/user-access.service';
  import { Subscription } from 'rxjs';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

@Component({
  selector: 'app-add-job-order',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-job-order.component.html',
  styleUrls: ['./add-job-order.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddJobOrderComponent {

    @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;


  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  // @Input() itemId: string = '';
  @Input('tabId') tabId!: number;
  @Input() state: any;
  @Input() tabFlg!: number;
@Input('itemId') itemId!: number;
dataList: any[] = [];
  emptyOperationRows = Array(5).fill(0);
  emptyBomRows = Array(5).fill(0);
  fileUrl = DattaConfig.fileUrl;
  login_user: any;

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

  workOrderSearchText: string = '';
  currentItemIndex: number = 0;

  // Model structure
  model: any = {
    location_id: '',
    job_order_no: '',
    order_date: new Date().toISOString().slice(0, 10),
    required_date: this.addOneWeek(new Date()),
    vendor_id: '',
    work_order_id: '',
    priority: 'Normal',
    status: 'Draft',
    remarks: '',
    prepared_by: '',
    color_code_by: '',
    attachments: [],
    items: [],
    operations: [],
    bom_details: []


  };

  location_list: any = [];
  sales_emp_list: any[] = [];
  payment_terms_list: any[] = [];
  cost_center_list: any[] = [];
  item_list: any[] = [];
  tax_group_list: any[] = [];
  warehouse_list: any[] = [];
  color_code_list: any[] = [];
  vendor_list: any[] = [];
  filteredVendorList: any[] = [];
  vendorSearchText: string = '';
  showVendorDropdown: boolean = false;
  is_disabled: boolean = false;
private subscription: Subscription;
  // UI states
  loading = false;
  isReadOnly = false;
  editMode = false;
  btnName = 'Save';
  types = "job_order";
  searchIconActive = false;
  showEmptyRow: boolean = true;
  uom_group_list: any;
  // Context menu
  // contextMenuOptions = [{ label: 'Delete', action: 'delete' }];
  table_type: any;
  table_index: any;
  selectedBomDetails: any;
 pagetitle: 'Sub Contract Job Order';
     current_date = new Date();

    public userPermissions: any = {};
  rateCategories = [
  { value: 'Q', label: 'Piece/Qty Basis' },
  { value: 'W', label: 'Weight Basis' }
];


  searchPreparedByIconActive = {
    prepared_by: false,
    color_code_by: false
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private toastr: ToastrService,
    private tabService: TabService,
    private masterService: MasterdataService,
    private warehouseService: WarehouseService,
    private iconButtonService: IconButtonService,
    private mService: NgbModal,
    private alertService: AlertService,
    private decimalPipe: DecimalPipe,
    private userService: UsersService,
    private userAccessService: UserAccessService,
        private contextMenuService: ContextmenuService,
  ) {
    this.login_user = this.userService.getEmpDetails();
  }

// ngOnInit() {
//   this.route.params.subscribe(params => {
//     this.itemId = params['id'] || '';
//     console.log("Route params loaded:", { itemId: this.itemId });

//     this.editMode = !!this.itemId;
//     this.initializeComponent();
//   });

//   this.fetchDropdownData();
// }
  
  ngOnInit() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_order');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_order');
    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
  }


  ngOnChanges(changes: SimpleChanges) {
    // if (changes['model']) {
    //   this.formChanged = true;
    //   console.log('Model changed:', changes['model'].currentValue);
    // }
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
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
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_order', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_order', this.model);
  }

  initializeRouteParams() {
    this.route.params.subscribe((params) => {
      this.itemId = params['id'] || '';
      this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
    });
  }


  handleItemIdChange() {
    this.itemId != 0 ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  


  fetchAdditionalData() {
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });
   
    this.warehouseService.getSalesempList().subscribe(dataList => {
      this.sales_emp_list = dataList;
    });
    this.warehouseService.getPaymenttermList().subscribe(dataList => {

      this.payment_terms_list = dataList;
    });
  }

 
     
     setupAddMode() {
         this.title = `Add ${this.pagetitle}`;
         this.btnName = "Save";
         this.getNextItem();
        // this.status_list = ['Planned']
         let invoice_date = this.current_date.toISOString().slice(0, 10);
         this.model.invoice_date = invoice_date;
         // this.model.posting_date = this.addOneMonth(this.current_date);
         this.model.posting_date = invoice_date;
       // this.title = "Add Purchase Order";
       // this.btnName = "Save";
       // this.editMode = true;
       // this.disableCompany = false;
       // this.initializeNewModel();
       // this.getNextItem();

     }

     setupEditMode(id: any) {
      //  this.title = `Edit WIP`;
       // this.title = "Edit Purchase Order";
       // this.editMode = true;
       // this.disableCompany = true;
       // this.btnName = "Update";
       // this.getItemData(id);
               //this.status_list = ['Planned', 'Released', 'Closed']
         //  this.title = "Edit Bill of Materials";
         this.editMode = true;
         this.btnName = "Update";
         this.getItemData(id);
         // setTimeout(() => {
         //   this.selectCountry(this.model.country_id);
         // }, 2000);
     }

     initializeNewModel() {
       this.model = {
         id: '',
         location_id: 1,
         status: 'Open',
         sales_emp_id: this.login_user.id,
         buyer: this.login_user || { last_name: '', first_name: '' },
         owner: { last_name: '', first_name: '' },
         approvedBy: [],
         items: [{
           id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
           discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: '',
         }],
        // branch_id: this.default_branch_id,
       };
       //this.is_disabled = false;
       const order_date = this.current_date.toISOString().slice(0, 10);
       this.model.order_date = order_date;
       this.model.valid_until = order_date;
       //this.model.valid_until = this.addOneMonth(this.current_date);
     }



  // private createEmptyItem(): any {
  //   return {
  //     id: '',
  //     is_selected: false,
  //     item_no: '',
  //     item_name: '',
  //     wo_no: '',
  //     wo_line_id: '',
  //     process_id: '',
  //     process_name: '',
  //     sequence_no: '',
  //     sp_oper_code: '',
  //     sp_oper_name: '',
  //     sp_sequence: '',
  //     uom_code: '',
  //     prefered_vendor_code: '',
  //     vendor_name: '',
  //     part_no: '',
  //     io_no: '',
  //     item_spec: '',
  //     part_description: '',
  //     size: '',
  //     drawing_no: '',
  //     color: '',
  //     tag_no: '',
  //     combo: '',
  //     sheet_no: '',
  //     yarn_fabric_color: '',
  //     length: '',
  //     width: '',
  //     thickness: '',
  //     warehouse_code: '',
  //     issue_warehouse: '',
  //     in_stock: '',
  //     stock_issue_warehouse: '',
  //     stores_sub_cont_stock: '',
  //     bom_warehouse_stock: '',
  //     production_stock: '',
  //     qc_stock: '',
  //     qty_in_nos: '',
  //     base_qty: '',
  //     required_qty: '',
  //     indent_qty: '',
  //     required_date: '',
  //     project_id: '',
  //     project_name: '',
  //     dim1_code: '',
  //     dim1_name: '',
  //     width1: '',
  //     dim2_code: '',
  //     dim2_name: '',
  //     dim3_code: '',
  //     height: '',
  //     dim3_name: '',
  //     dim4_code: '',
  //     dim4_name: '',
  //     height1: '',
  //     dim5_code: '',
  //     dim5_name: '',
  //     dia: '',
  //     allocated_qty: '',
  //     procurement_qty: '',
  //     issue_qty: '',
  //     purchase_indent_qty: '',
  //     return_ind_qty: '',
  //     return_qty: '',
  //     cancel: '',
  //     open_issue_qty: '',
  //     remarks: ''
  //   };
  // }

  // private createEmptyOperation(): any {
  //   return {
  //     item_id: '',
  //     process_id: '',
  //     process_name: '',
  //     sequence_no: '',
  //     work_place: '',
  //     work_center: '',
  //     sp_oper_code: '',
  //     sp_oper_name: '',
  //     machine_no: '',
  //     machine_description: '',
  //     setup_time: '',
  //     cycle_time: '',
  //     qty_per_hr: '',
  //     selected: false
  //   };
  // }

  // private createEmptyBomDetail(): any {
  //   return {
  //     item_id: '',
  //     item_no: '',
  //     description: '',
  //     process_id: '',
  //     uom_group_id: '',
  //     quantity: '',
  //     warehouse_id: '',
  //     issue_method: '',
  //     last_purchase_price: '',
  //     remarks: '',
  //     selected: false
  //   };
  // }

  // Helper methods
  addOneWeek(date: Date): string {
    const d = new Date(date);
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
    }
    return '';
  }
 preventNegative(event: KeyboardEvent): void {
       // Prevent input of the '-' key
       if (event.key === '-' || event.key === '+' || event.key === 'e') {
         event.preventDefault();
       }
     }
   checkQuantity(item: any, index: number, input: HTMLInputElement) {
  // 1. Validation: job_order_qty should not exceed pending_order_qty
  if (item.job_order_qty > item.pending_order_qty) {
    this.alertService.showAlert(
      "Warning!", 
      `Job order quantity cannot exceed Pending Order Qty (${item.pending_order_qty}).`, 
      "warning"
    );
    item.job_order_qty = item.pending_order_qty; // reset
  }

  // 2. Update BOM details tab (assuming you have a bom_details array)
  if (this.model.bom_details && this.model.bom_details.length > 0) {
    this.model.bom_details.forEach((bom: any) => {
      if (bom.wo_id === item.wo_id) {   // match BOM row with current item
        bom.plan_qty = item.job_order_qty;  // set plan_qty = job_order_qty
        bom.consumed_qty = (bom.plan_qty || 0) * (bom.base_qty || 0); // recalc
      }
    });
  }
}

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }

  // Data methods
  fetchDropdownData() {
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => this.location_list = dataList);
  }
 getUOMName(uom_code: any): string {
      const uom = this.uom_group_list.find(uom => uom.id == uom_code);
      return uom ? uom.name : '';
    }
     getTaxRate(code: any): string {
    const uom = this.tax_group_list?.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }
recalculateRow(item: any) {
  const qty = parseFloat(item.job_order_qty) || 0;
  const rate = parseFloat(item.rate) || 0;

  // total = qty * rate (3 decimals)
  item.sub_total_amount = parseFloat((qty * rate).toFixed(3));

  // reapply tax if tax_code already chosen
  //this.onchangeTaxcode(item);
}

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    //this.updateGrandTotal();
  }

calculateTotal(item: any): number {
  const tax_rate = parseFloat(item.tax_rate) || 0;           // e.g. 5
  const sub_total_amount = parseFloat(item.sub_total_amount) || 0; // e.g. 1000

  // tax_amount = subtotal * (rate/100)
  item.tax_amount = parseFloat(((sub_total_amount * tax_rate) / 100).toFixed(3));

  // total = subtotal + tax_amount
  item.total_amount = parseFloat((sub_total_amount + item.tax_amount).toFixed(3));

  return item.total_amount;
}

   getDropdownData() {
      this.apiService.get('common/getDropdownData')
        .subscribe(
          data => {
            //  console.log(data.message);
            var dataList = data.data;
            this.sales_emp_list = dataList?.sales_emp_list;
            this.payment_terms_list = dataList?.payment_terms_list;
            this.uom_group_list = dataList?.uom_group_list;
            this.location_list = dataList?.location_list;
            this.cost_center_list = dataList?.cost_center_list;
            this.item_list = dataList?.item_list;
            this.tax_group_list = dataList?.tax_group_list;
            this.warehouse_list = dataList?.warehouse_list;
          });
    }
// getItemData(item_id: any) {
//   this.apiService.get('joborder/' + item_id)
//     .subscribe(res => {
//       console.log('API Raw Response:', res);
//       console.log('Data:', res.data);

//       this.model = res.data;

//       // Items must be an array
//       if (this.model.items && !Array.isArray(this.model.items)) {
//         this.model.items = [this.model.items];
//       }

//       // bom_details must be an array
//       if (this.model.bom_details && !Array.isArray(this.model.bom_details)) {
//         this.model.bom_details = [this.model.bom_details];
//       }

//       // Fix type field
//       this.model.type = this.model.type?.trim() || '';

//       console.log('Final Model:', this.model);
//     });
// }

getItemData(item_id: any) {
  this.apiService.get('joborder/' + item_id).subscribe(data => {
    this.model = data.data;

    // Always force items into an array
    this.model.items = Array.isArray(this.model.items) ? this.model.items : [];

    // Always force bom_details into an array
    this.model.bom_details = Array.isArray(this.model.bom_details) ? this.model.bom_details : [];

    // Assign to dataList (or whatever table binding variable)
    this.dataList = this.model.items;

    console.log("Final items:", this.dataList);
  });
}

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.job_order_no = data.data;
          } else {
            this.model.job_order_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
          }
        }
      );
  }

  // getJobOrderData(job_order_id: string) {
  //   this.apiService.get('joborder/' + job_order_id)
  //     .subscribe(data => {
  //       this.model = data.data;
  //       if (!this.model.items || this.model.items.length === 0) {
  //         this.addEmptyItemRow();
  //       }
  //     });
  // }
// getJobOrderData(job_order_id: string) {
//   this.apiService.get('joborder/' + job_order_id)
//     .subscribe(data => {
//       const response = data.data;

//       // Initialize main model with default values
//       this.model = {
//         location_id: response.location_id || '',
//         job_order_no: response.job_order_no || '',
//         order_date: response.order_date || new Date().toISOString().slice(0, 10),
//         required_date: response.required_date || this.addOneWeek(new Date()),
//         vendor_id: response.vendor_id || '',
//         work_order_id: response.work_order_id || '',
//         priority: response.priority || 'Normal',
//         status: response.status || 'Draft',
//         remarks: response.remarks || '',
//         prepared_by: response.prepared_by || this.login_user.id,
//         color_code_by: response.color_code_by || '',
//         attachments: response.attachments || [],
//         items: [],
//         operations: [],
//         bom_details: []
//       };

//       // Map items - including all properties from both API and your model
//       if (response.items && response.items.length > 0) {


//         this.model.items = response.items.map(item => ({
//           ...this.createEmptyItem(), // Start with all empty fields
//           id: item.id,
//           order_id: item.order_id,
//           item_id: item.item_id,
//           item_no: item.item_no,
//           part_no: item.part_no,
//           part_description: item.part_description,
//           uom_code: item.uom_code,
//           required_qty: item.required_qty,
//           remarks: item.remarks
//         }));
//       } else {
//         this.addEmptyItemRow();
//       }

//       // Map operations - ensure all fields are properly mapped
//       if (response.operations && response.operations.length > 0) {
//            console.log("response.items", response.operations);
//         this.model.operations = response.operations.map(op => ({
//           ...this.createEmptyOperation(), // Start with all empty fields
//           id: op.id,
//           order_id: op.order_id,
//           item_id: op.item_id,
//           process_id: op.process_id,
//           process_name: op.process_name || '',
//           sequence_no: op.sequence_no || '',
//           work_place: op.work_place || '',
//           work_center: op.work_center || '',
//           sp_oper_code: op.sp_oper_code || '',
//           sp_oper_name: op.sp_oper_name || '',
//           machine_no: op.machine_no || '',
//           machine_description: op.machine_description || '',
//           setup_time: op.setup_time || '',
//           cycle_time: op.cycle_time || '',
//           qty_per_hr: op.qty_per_hr || '',
//           selected: op.selected
//         }));
//       } else {
//         this.model.operations = [this.createEmptyOperation()];
//       }

//       // Map BOM details - ensure all fields are properly mapped
//       if (response.bom_details && response.bom_details.length > 0) {
//         this.model.bom_details = response.bom_details.map(bom => ({
//           ...this.createEmptyBomDetail(),
//           id: bom.id,
//           order_id: bom.order_id,
//           item_id: bom.item_id,
//           process_id: bom.process_id,
//           item_no: bom.item_no || '',
//           description: bom.description || '',
//           uom_group_id: bom.uom_group_id || '',
//           quantity: bom.quantity || '',
//           warehouse_id: bom.warehouse_id || '',
//           issue_method: bom.issue_method || '',
//           last_purchase_price: bom.last_purchase_price || '',
//           remarks: bom.remarks || '',
//             selected: bom.selected
//         }));
//       } else {
//         this.model.bom_details = [this.createEmptyBomDetail()];
//       }

//       console.log('Model after assignment:', this.model);
//       // console.log('Operations:', this.model.operations);
//       // console.log('BOM Details:', this.model.bom_details);
//     });
// }
  filterVendors() {
    if (this.vendorSearchText) {
      this.filteredVendorList = this.vendor_list.filter(vendor =>
        vendor.name.toLowerCase().includes(this.vendorSearchText.toLowerCase()) ||
        vendor.code.toLowerCase().includes(this.vendorSearchText.toLowerCase())
      );
    } else {
      this.filteredVendorList = [...this.vendor_list];
    }
  }

  selectVendor(vendor: any) {
    this.model.vendor_id = vendor.id;
    this.vendorSearchText = vendor.name;
    this.showVendorDropdown = false;
  }

  hideVendorDropdown() {
    setTimeout(() => {
      this.showVendorDropdown = false;
    }, 200);
  }

  // Item row methods
  // addEmptyItemRow() {
  //   this.model.items.push(this.createEmptyItem());
  // }

  // ensureEmptyRow() {
  //   const lastRow = this.model.items[this.model.items.length - 1];
  //   if (!lastRow || lastRow.item_no) {
  //     this.addEmptyItemRow();
  //   }
  // }

    addInput(item: any) {
         const allItemsHaveIds = this.model.items.every(item => item.wo_line_no != '');
         if (allItemsHaveIds) {
           this.model.items.push({
              id: '',
  wo_no: '',
  wo_line_no: '',
  production_code: '',
  production_name: '',
  operation_code: '',
  operation_name: '',
  sequence_no: '',
  uom: '',
  whs_code: '',
  in_stock: '',
  pending_order_qty: '',
  order_qty: '',
  rate: '',
  rate_category: '',
  total: '',
  tax_code: '',
  tax_amount: '',
  amount: ''
           });

           // Update the grand total
          // this.updateGrandTotal();
         }
       }

  checkIndentQty(item: any) {
    const baseQty = parseFloat(item.base_qty) || 0;
    const indentQty = parseFloat(item.indent_qty) || 0;

    if (indentQty > baseQty) {
      this.alertService.showAlert("Warning!", "Indent Qty cannot be greater than Base Qty", "warning");
      item.indent_qty = baseQty;
    }
  }

  toggleItemsSelected(event: any, item: any) {
    this.model.items.forEach((i: any) => {
      i.is_selected = false;
    });
    item.is_selected = true;
    this.selectedBomDetails = this.getBomDetailsForItem(item.id);
  }

  getBomDetailsForItem(itemId: string | undefined): any[] {
    if (!itemId) return [];
    return this.model.bom_details.filter((bom: any) => bom.item_id === itemId);
  }

  getOperationsForItem(itemId: string | undefined): any[] {
    if (!itemId) return [];
    return this.model.operations.filter((op: any) => op.item_id === itemId);
  }

  // Modal methods
  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    this.currentItemIndex = index;

    if (type === "items" && index !== '') {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 2;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_name = item.name;
        this.model.items[index].item_id = item.id;
        modalRef.close();
      });
    }
    else if (type === "componentRouting" && index !== '') {
      modalRef = this.mService.open(FindComponentRoutingComponent, modalOptions);
      modalRef.componentInstance.selectedComponentRouting.subscribe((item: any) => {
        this.model.items[index].id = item.id;
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_name = item.name;

        this.apiService.get('componentrouting/' + item.id).subscribe(
          (data: any) => {
            const routingData = data.data;


            this.model.operations = this.model.operations.filter(
              (op: any) => op.item_id !== item.id
            );

            this.model.bom_details = this.model.bom_details.filter(
              (bom: any) => bom.item_id !== item.id
            );

            // Process operations
            if (routingData.items && routingData.items.length > 0) {
              routingData.items.forEach((processItem: any) => {
                const operation = {
                  item_id: item.id,
                  process_id: processItem.process_id || '',
                  process_name: processItem.process_description || '',
                  sequence_no: processItem.sequence_no || '',
                  work_place: processItem.work_place || '',
                  work_center: processItem.work_center || '',
                  sp_oper_code: '',
                  sp_oper_name: '',
                  machine_no: '',
                  machine_description: '',
                  setup_time: processItem.setup_time || '',
                  cycle_time: processItem.cycle_time || '',
                  qty_per_hr: processItem.qty_per_hr || '',
                  selected: false
                };

                if (routingData.machine_details) {
                  const machine = routingData.machine_details.find(
                    (m: any) => m.process_id === processItem.process_id
                  );
                  if (machine) {
                    operation.sp_oper_code = machine.machine_no || '';
                    operation.sp_oper_name = machine.description || '';
                    operation.machine_no = machine.machine_no || '';
                    operation.machine_description = machine.description || '';
                  }
                }

                this.model.operations.push(operation);
              });
            }

            // Process BOM details
            if (routingData.bom_details_view && routingData.bom_details_view.length > 0) {
              routingData.bom_details_view.forEach((bomItem: any) => {
                const bomDetail = {
                  item_id: item.id,
                  process_id: routingData.items?.[0]?.process_id || '',
                  bom_id: bomItem.bom_id || '',
                  item_no: bomItem.item_no || '',
                  description: bomItem.description || '',
                  uom_group_id: bomItem.uom_group_id || '',
                  quantity: bomItem.quantity || '',
                  warehouse_id: bomItem.warehouse_id || '',
                  issue_method: bomItem.issue_method || '',
                  last_purchase_price: bomItem.last_purchase_price || '',
                  remarks: bomItem.remarks || '',
                  selected: true
                };

                this.model.bom_details.push(bomDetail);
              });

              // Set item details from first BOM item
              const bomItem = routingData.bom_details_view[0];
              this.model.items[index].part_no = bomItem.item_no || '';
              this.model.items[index].part_description = bomItem.description || '';
              this.model.items[index].uom_code = bomItem.uom_group_id || '';
            }

            this.model.items[index].drawing_no = routingData.drawing_no || '';
            modalRef.close();
          },
          error => {
            console.error('Error fetching component routing details:', error);
            this.toastr.error('Failed to load component routing details', 'Error');
            modalRef.close();
          }
        );
      });
    }
     else if (type === "vendor") {
          modalRef = this.mService.open(FindpartnerComponent, modalOptions);
          modalRef.componentInstance.partner_type = "supplier_vendor";
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            this.model.vendor_id = item.id;
            this.model.vendor_name = item.name;
            modalRef.close();
          });
        }
    else if (type === "sales_emp") {
      modalRef = this.mService.open(SalesempComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.prepared_by = item.id;
        modalRef.close();
      });
    }
else if (type === "work_order") {
  const modalRef = this.mService.open(FindWoComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;

  modalRef.componentInstance.item_listed = 0;
  modalRef.componentInstance.type = 'wororderdetails_items_routings_basedItemID';

  modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
    console.log("Work Orders Selected from Modal (raw):", selectedItems);

    if (!Array.isArray(selectedItems)) {
      selectedItems = [selectedItems]; // fallback if single object
    }

    // ✅ only keep rows where user has checked
    const checkedItems = selectedItems.filter(x => x.is_selected);
console.log("checkedItems:",checkedItems)
    checkedItems.forEach(itemData => {
      // Push BOM items for selected work order
      if (itemData.bom_details && itemData.bom_details.length) {
        const bomItemsToAdd = itemData.bom_details.map((r: any) => ({
          ...r,
          bom_qty: r.quantity,
          wo_id: itemData.WorkOrderID,   // track WO id
          wo_items_line_id: r.wo_items_line_id,               // track BOM line id
          //uom_code: r.uom_code?.split(',')[0] || r.uom_code
          
        }));

        // Avoid duplicates
bomItemsToAdd.forEach(bom => {
  console.log("🔎 BOM candidate:", {
    id: bom.id,
    wo_id: bom.wo_id,
    wo_items_line_id: bom.wo_items_line_id,
    item_no: bom.item_no
  });

  const exists = this.model.bom_details.some(
    x => x.wo_id === bom.wo_id && x.wo_items_line_id === bom.wo_items_line_id
  );

  console.log("Already exists?", exists);

  if (!exists) {
    this.model.bom_details.push(bom);
    console.log("✅ Pushed:", bom.item_no);
  } else {
    console.log("⏩ Skipped duplicate:", bom.item_no);
  }
});

      }

      // Push Routing items for selected work order
      if (itemData.items && itemData.items.length) {
        const routingItemsToAdd = itemData.items.map((r: any) => ({
          ...r,
          new_sequence_no: r.sequence_no,
          wo_id: itemData.WorkOrderID,
          pending_order_qty :r.total_order_qty,
          job_order_qty :parseFloat(Number(r.total_order_qty).toFixed(3)),
        }));

        routingItemsToAdd.forEach(route => {
        const exists = this.model.items?.some(
  x => x.wo_id === route.wo_id && x.wo_routings_line_id === route.wo_routings_line_id
);
          if (!exists) {
            //if (!this.model.items) this.model.items = []; // init if undefined
            this.model.items.push(route);
          }
        });
      }
    });

    console.log('✅ Updated BOM Items:', this.model.bom_details);
    console.log('✅ Updated Routing Items:', this.model.items);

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
        this.model.work_order_id = item.id;



        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }


    else if (type === "wo_item_selection") {

    }
    else if (type == "prepared_by" || type == "color_code_by") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type == "prepared_by") {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        }
        else if (type == "color_code_by") {
          this.model.colorCodeBy = item;
          this.model.color_code_by = item.id;
        }
        modalRef.close();
      });
    }
  }

  // Form submission
  saveFormsubmit(f: NgForm) {
    this.model.vendor_id = this.vendorSearchText;

    // Get selected operations and their process IDs
    const selectedOperations = this.model.operations.filter(op =>
      op.selected && op.process_id
    );
    const selectedProcessIds = selectedOperations.map(op => op.process_id);

    // Automatically include ALL BOM details for selected processes
    const relevantBomDetails = this.model.bom_details.filter(bom =>
      selectedProcessIds.includes(bom.process_id)
    );

    if (f.invalid) {
      this.toastr.error('Please fill all required fields', 'Error');
      return;
    }

    const hasEmptyItems = this.model.items.some((item: any) => item.item_no === '');
    if (hasEmptyItems) {
      this.toastr.error('Please fill all item details', 'Error');
      return;
    }

    const payload = {
      ...this.model,
      selected_operations: selectedOperations,
      bom_details: relevantBomDetails
    };

    console.log('✅ Final Payload:', payload);

    // if (!this.itemId) {
    //   this.saveJobOrder();
    // } else {
    //   this.updateJobOrder();

    if (this.editMode && !this.itemId) {
  console.error("Edit mode but no ID!");
  return;
}
    // }
     if (this.editMode) {
    this.updateJobOrder();
  } else {
    this.saveJobOrder();
  }
  }

  saveJobOrder() {
    this.loading = true;
    this.apiService.post('joborder/add', this.model)
      .subscribe({
        next: (data) => {
          if (data.status === "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setJobWorkOrderDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.toastr.error('Failed to save job order', 'Error');
        }
      });
  }

  updateJobOrder() {
    this.loading = true;
    this.apiService.post('joborder/update/' + this.itemId, this.model)
      .subscribe({
        next: (data) => {
          if (data.status === "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setJobWorkOrderDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.toastr.error('Failed to update job order', 'Error');
        }
      });
  }

  // Context menu and item deletion
  onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
    event.preventDefault();
    this.table_type = table_type;
    this.table_index = index;
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }
 updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }
  deleteItem(item: any, index: number, table_type: any): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this item?')
      .then((result) => {
        if (result.isConfirmed) {
          if (item.id) {
            this.apiService.get('joborder/deleteItem/' + item.id)
              .subscribe(data => {
                if (data.status === 'success') {
                  this.model.items.splice(index, 1);
                 // this.ensureEmptyRow();
                  this.toastr.success('Item deleted successfully', 'Success');
                } else {
                  this.toastr.error(data.message, 'Error');
                }
              });
          } else {
            this.model.items.splice(index, 1);
            //this.ensureEmptyRow();
          }
        }
      });
  }

  // Navigation
  back() {
    this.tabService.back('job-order', this.tabId);
  }

  // Empty rows for table formatting
  get emptyRows() {
    const minRows = 5;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  // Handle key events
  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  // Icon button methods
  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'joborder');
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseReceipt(this.model, 'joborder');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'joborder');
  }

  findRecord() {
    this.title = "View Job Order";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'joborder');
  }

  addNewRecord() {
    this.title = "View Job Order";
    this.title = "Add Job Order";
    this.is_disabled = false;
    this.iconButtonService.addNewRecord('joborder', this, this.model.id);
  }

  firstRecord() {
    this.title = "View Job Order";
    this.iconButtonService.firstRecord('joborder', this.model.id);
  }

  previousRecord() {
    this.title = "View Job Order";
    this.iconButtonService.previousRecord(this.model.id, 'joborder');
  }

  nextRecord() {
    this.title = "View Job Order";
    this.iconButtonService.nextRecord(this.model.id, 'joborder');
  }

  async lastRecord() {
    this.title = "View Job Order";
    await this.iconButtonService.lastRecord(this.model.id, 'joborder');
  }

  async duplicateRecord() {
    this.title = "View Job Order";
    await this.iconButtonService.duplicateRecord('joborder', this.model);
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleSearchIconPreparedBy(state: boolean, field: string): void {
    if (field && this.searchPreparedByIconActive.hasOwnProperty(field)) {
      this.searchPreparedByIconActive[field] = state;
    }
  }

  toggleOperationSelected(event: MouseEvent, operation: any) {
    event.stopPropagation();
    operation.is_selected = !operation.is_selected;
  }

  toggleBOMSelected(event: MouseEvent, bom: any) {
    event.stopPropagation();
    bom.is_selected = !bom.is_selected;
  }

  addOperation(operation: any) {
    // Implementation if needed
  }

  addBomDetail(bom: any) {
    // Implementation if needed
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;

    if (option.action === 'delete') {
      this.deleteItem(item, this.table_index, this.table_type);
    }
  }

  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false
    };

    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
}
