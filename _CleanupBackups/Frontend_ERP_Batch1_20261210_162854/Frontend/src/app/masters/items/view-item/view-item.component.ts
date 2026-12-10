import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ItemsComponent } from '../items.component';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindwhseComponent } from '../../warehouses/findwhse/findwhse.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AlertService } from 'src/app/_services/alert.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-view-item',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-item.component.html',
  styleUrl: './view-item.component.scss'
})
export class ViewItemComponent {

  isViewOnly = true; // this page is view-only, never editable
  // add these new properties:
  itemHistoryList: any[] = [];
  filteredItemHistoryList: any[] = [];
  itemHistoryLoading: boolean = false;
  itemHistoryLoaded: boolean = false;
  itemHistoryFromDate: string = '';
  itemHistoryToDate: string = '';
  itemHistoryDocType: string = '';
  itemHistoryWarehouseId: any = '';
  itemHistoryDocTypes: string[] = [
    'Material Issue',
    'Material Receipt',
    'Purchase Order (GRPO)',
    'Purchase Credit Memo',
    'Sales Delivery',
    'Sales Credit Memo'
  ];
 
  @ViewChild('searchInput') searchInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  searchIconActive = false;
  selected_whse: any = [{ id: '', warehouse_name: '', warehouse_code: '' }];
  warehouse_list: any;
  btnName: any;
  selectedItems: number[] = [];
  id: string;

  viewFiles(filepath: any) {
    let url = DattaConfig.fileUrl + "/" + filepath;
    alert(url);
  }
  fileUrl = DattaConfig.fileUrl;
  types = "items";
  title: any = "Add Business Partner";
  model: any = {
    "id": "",
    "is_active": 1,
    // "item_code": "1",
    // "item_no": "123",
    // "foreign_name": "test",
    // "name": "Test UoM Group",
    // "item_group_id": "1",
    // "uom_group_id": "1",
    // "price_list_id": "1",
    // "item_listed": {
    //   "inventory": false,
    //   "sales": false,
    //   "purchase": false
    // },
    // "manufacturer_id": "1",
    // "shipping_type_id": "1",
    // "manage_itemby_id": "1",
    // "status": "sales",
    // "additional_identifier": "ewr",
    "warehouse_list": [{ id: '', item_id: '', warehouse_id: '', is_locked: '', warehouse: { id: '', warehouse_code: '', warehouse_name: '' } }]
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = '';
  //@Output() saveItem = new EventEmitter<any>();
  //@Output() updateItem = new EventEmitter<any>();
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  shippingtype_list: any;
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
  branch_list: any;
  industry_list: any;
  country_list: any;
  payment_block_list: any;
  allocation_code_list: any;
  vendor_list: any;
  item_groups_list: any;
  uom_groups_list: any;
  manufacturers_list: any;
  manage_itemby_list: any;
  customs_groups_list: any;
  tax_groups_list: any;
  valuation_method_list: any = [];
  gl_accounts_list: any;
  planning_method_list: any = [

  ];
  procurement_method_list: any = [

  ];
  issue_method_list: any;
  order_intervals_list: any;

  manage_mehtod_list: any = [
    "On Every Transcation",
    "On Release Only"
  ]

  errors: Array<string> = [];
  iconButtonConfig = [
    // {
    //   name: 'Print',
    //   onclickevent: () => this.printRecord()
    // },
    // {
    //   name: 'Excel',
    //   onclickevent: () => this.excelRecord()
    // },
    // // {
    // //   name: 'Word',
    // //   onclickevent: () => void()
    // // },
    // {
    //   name: 'PDF',
    //   onclickevent: () => this.viewReport()
    // },

    // {
    //   name: 'Find',
    //   onclickevent: () => this.findRecord()
    // },
    // {
    //   name: 'Add New',
    //   onclickevent: () => this.addNewRecord()
    // },
    // {
    //   name: 'First Record',
    //   onclickevent: () => this.firstRecord()
    // },
    // {
    //   name: 'Previous Record',
    //   onclickevent: () => this.previousRecord()
    // },
    // {
    //   name: 'Next Record',
    //   onclickevent: () => this.nextRecord()
    // },

    // {
    //   name: 'Last Record',
    //   onclickevent: () => this.lastRecord()
    // },
    // {
    //   name: 'Duplicate',
    //   onclickevent: () => this.duplicateRecord()
    // },
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ]

  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  private menuId = 14; // The ID for this menu
  public userPermissions: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: ItemsComponent,
    private toastr: ToastrService,
    private mService: NgbModal,
    private masterService: MasterdataService,
    private alertService: AlertService,
    private userAccessService: UserAccessService,
    private iconButtonService: IconButtonService,
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;

    


      if (this.itemId == "") {

        // this.title = "Add Item";
        this.btnName = "Save";
      }
      else {
        //  this.title = "Edit Item";
        this.btnName = "Update";
        this.editMode = true;
        this.getItemData(this.itemId);
      }
      
      this.getDropdownData();
   
  }

  // checkboxChanged(){
  //   var it = this.getSelectedItems()
  //   console.log(it);
  // }

  // isAtLeastOneSelected(): boolean {
  //   return Object.values(this.model.item_listed).some(value => value === true);
  // }

  // // To get all selected items in an array
  // getSelectedItems(): string[] {
  //   return Object.keys(this.model.item_listed).filter(key => this.model.item_listed[key] === true);
  // }

  send() { this.ngForm.onSubmit(undefined); }

  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = this.model.id;
    if (itemId == "") {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }
  onCheckboxChange(event: Event, value: number) {
    const checkbox = event.target as HTMLInputElement;
    if (checkbox.checked) {
      if (!this.selectedItems.includes(value)) {
        this.selectedItems.push(value);
      }
    } else {
      const index = this.selectedItems.indexOf(value);
      if (index > -1) {
        this.selectedItems.splice(index, 1);
      }
    }
    this.model.item_listed = this.selectedItems.join(',');
  }

  isCheckboxSelected(value: number): boolean {
    if (!this.model.item_listed) return false;
    return this.model.item_listed.split(',').map(Number).includes(value);
  }
  getItemData(item_id) {
    this.apiService.get('items/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
            this.model.installation_required =
          (this.model.installation_required === true || this.model.installation_required == 1) ? 1 : 0;

          if (this.model.warehouse_stocks && this.model.warehouse_stocks.length > 0) {
            this.model.warehouse_list = this.model.warehouse_stocks.map((stock: any) => ({
              id: stock.item_warehouse_id || '',
              item_id: stock.item_id || this.model.id,
              warehouse_id: stock.warehouse_id,
              is_locked: stock.is_locked || false,
              is_default: stock.is_default == 1 || stock.is_default === true,
              stock_available: stock.stock_available || 0,
              item_cost: stock.item_cost || 0,
              committed_qty: stock.committed_qty || 0,
              ordered_qty: stock.ordered_qty || 0,
              sailing_qty: stock.sailing_qty || 0,
              sailing_qty_1: stock.sailing_qty_1 || 0,
              sailing_qty_2: stock.sailing_qty_2 || 0,
              container_dispatch_date_1: stock.container_dispatch_date_1 || null,
              container_arrival_date_1: stock.container_arrival_date_1 || null,
              container_dispatch_date_2: stock.container_dispatch_date_2 || null,
              container_arrival_date_2: stock.container_arrival_date_2 || null,
              warehouse: {
                id: stock.warehouse_id,
                warehouse_code: stock.warehouse_code || '',
                warehouse_name: stock.warehouse_name || ''
              }
            }));
          } else {
            this.model.warehouse_list = [{
              id: '', item_id: '', warehouse_id: '', is_locked: '',
              warehouse: { id: '', warehouse_code: '', warehouse_name: '' }
            }];
          }
        }
      );
  }

  getDropdownData() {
    this.apiService.get('items/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.shippingtype_list = dataList?.shippingtype_list;
          this.currency_list = dataList?.currency_list;
          this.group_list = dataList?.group_list;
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
          this.vendor_list = dataList?.vendor_list;
          this.item_groups_list = dataList?.item_groups_list;
          this.uom_groups_list = dataList?.uom_groups_list;
          this.manufacturers_list = dataList?.manufacturers_list;
          this.manage_itemby_list = dataList?.manage_itemby_list;
          this.customs_groups_list = dataList?.customs_groups_list;
          this.tax_groups_list = dataList?.tax_groups_list;
          this.order_intervals_list = dataList?.order_intervals_list;
          this.planning_method_list = dataList?.planning_method_list,
            this.procurement_method_list = dataList?.procurement_method_list,
            this.issue_method_list = dataList?.issue_method_list;
          this.gl_accounts_list = dataList?.gl_accounts_list;
          this.valuation_method_list = dataList?.valuation_method_list;
          console.log('this.country_list:' + JSON.stringify(this.country_list));
        });
  }


  onFileChange(event: any) {
    let files = event.target.files;
    var reader = new FileReader();

    reader.onload = (event: any) => {
      //this.fileToUpload =  event.target.result;
    }
    // Check if there are files and if they are valid
    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    }
    else {
      reader.readAsDataURL(event.target.files[0]);
      console.log(event.target.files);
      this.uploadAttachments(this.model.id, event.target.files);
    }


  }

  uploadAttachments(item_id: any, files: any[]) {
    this.loading = true;
    this.errors = []; // Clear error

    // Check if there are files and if they are valid
    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    }

    const formData = new FormData(); // Initialize FormData object

    // Append each file to the FormData object
    for (let j = 0; j < files.length; j++) {
      formData.append("files", files[j], files[j].name);
    }

    // Display formData for debugging purposes
    console.log("FormData:", formData);

    this.apiService.post('items/uploadAttachment/' + item_id, formData)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.loading = false;
            this.toastr.success(data.message, 'Success');

            // Clear file input field
            if (this.fileInput) {
              this.fileInput.nativeElement.value = '';
            }

            this.model.attachments_list = data.attachments_list;
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  private isValidFiles(files) {
    // Check Number of files
    if (files.length > this.maxFiles) {
      this.errors.push("Error: At a time you can upload only " + this.maxFiles + " files");
      return false;
    }
    this.isValidFileExtension(files);
    return this.errors.length === 0;
  }
  private isValidFileExtension(files) {
    // Make array of file extensions
    var extensions = (this.fileExt.split(','))
      .map(function (x) { return x.toLocaleUpperCase().trim() });
    for (var i = 0; i < files.length; i++) {
      // Get file extension
      var ext = files[i].name.toUpperCase().split('.').pop() || files[i].name;
      // Check the extension exists
      var exists = extensions.includes(ext);
      if (!exists) {
        this.errors.push("Error (Extension): " + files[i].name);
      }
      // Check file size
      this.isValidFileSize(files[i]);
    }
  }

  private isValidFileSize(file) {
    var fileSizeinMB = file.size / (1024 * 1000);
    var size = Math.round(fileSizeinMB * 100) / 100; // convert upto 2 decimal place
    if (size > this.maxSize)
      this.errors.push("Error (File Size): " + file.name + ": exceed file size limit of " + this.maxSize + "MB ( " + size + "MB )");
  }

  deleteFile(file_id: any, item_id: any) {

    this.apiService.post('items/deleteAttachment', { file_id: file_id, item_id: item_id, attach_type: 'items' })
      .subscribe(
        data => {
          if (data.status == "success") {
            this.loading = false;
            this.toastr.success(data.message, 'Success');
            if (this.fileInput) {
              this.fileInput.nativeElement.value = '';
            }
            // this.getAll();
            this.model.attachments_list = data.attachments_list;
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }


  openAddWhseModal(index: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(FindwhseComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((warehouse: any) => {
      // Check if warehouse with the same id already exists in selected_whse
      //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);

      if (index !== -1) {
        // If warehouse with the same id exists, update it
        const exists = this.model.warehouse_list.some((item: { id: any; warehouse_name: any; warehouse_code: any; }) =>
          item.id == warehouse.id
        );
        if (!exists) {
          // If warehouse with the same properties does not exist, push it into the array
          this.model.warehouse_list[index].warehouse = warehouse;
          console.log('insert selected_whse : ', this.model.warehouse_list)
        }
        else {
          //alert('already selected this warehouse');
          this.alertService.showAlert("Already Exists", "Please select another warehouse");
          return;
        }

        this.model.selected_whse = this.selected_whse;
      } else {
        // If warehouse with the same id does not exist, add it to the array
        // this.selected_whse.push(warehouse);
        const exists = this.model.warehouse_list.some((item: { id: any; warehouse_name: any; warehouse_code: any; }) =>
          item.id == warehouse.id
        );

        if (!exists) {
          // If warehouse with the same properties does not exist, push it into the array
          this.model.warehouse_list.push(warehouse);
          console.log('insert selected_whse : ', this.model.warehouse_list)
        }
        else {
          alert('already selected this warehouse');
        }
      }
      const exists1 = this.model.warehouse_list.some((item: any) =>
        item.warehouse.id === "" &&
        item.warehouse.warehouse_name === "" &&
        item.warehouse.warehouse_code === ""
      );

      if (!exists1) {
        // If warehouse with the same properties does not exist, push it into the array

        this.model.warehouse_list.push({ id: '', item_id: '', warehouse_id: '', is_locked: '', warehouse: { id: '', warehouse_code: '', warehouse_name: '' } });
      }
      console.log("Selected warehouse:", warehouse);
      // Optionally, close the modal or perform any other actions
      modalRef.close();
    });

  }

  // selectedWarehouse(warehouse: any){
  //   console.log(warehouse);
  //   this.selected_whse.push(warehouse);
  //   console.log("this.selected_whse:",this.selected_whse);
  //  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }

  toggleDefault(event: any, item: any) {
    this.model.warehouse_list.forEach(warehouse => {
      warehouse.is_default = false;
    });
    item.is_default = event.target.checked; // Update item.is_default with the new checkbox value
  }

  saveItem(model: any) {

    this.apiService.post('items/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();
            // this.dataList = data.data;
            this.back();
            this.masterService.setDataList(data.data);
            // console.log('this.dataList:'+JSON.stringify(this.dataList));
            this.modalService.close();


          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('items/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            //this.branchList = data.data;
            //this.getAll();
            // this.cdr.detectChanges();
            // console.log('this.branchList:'+JSON.stringify(this.branchList));
            this.back();
            this.modalService.close();

          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  changePriceList(price_list_id: any, item_id: any) {

    this.apiService.post('pricelist/getItemPriceByParentId', { price_list_id, item_id })
      .subscribe(
        data => {
          if (data.status == "success") {
            let dataList = data.data;
            this.model.unit_price = dataList?.price;

          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }


  findRecord() {
    this.title = "View Items";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'items');
  }

  addNewRecord() {
    this.title = "View Items";
    this.title = "Add Items";
    this.iconButtonService.addNewRecord('items');
  }

  previousRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.previousRecord(this.findNo, 'items');
  }

  nextRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.nextRecord(this.findNo, 'items');
  }

  firstRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.firstRecord('items');
  }

  async lastRecord() {
    this.title = "View Items";
    await this.iconButtonService.lastRecord(this.findNo, 'items');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'items');
  }

  async duplicateRecord() {
    this.title = "Add Items";
    await this.iconButtonService.duplicateRecord('items', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'items');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '');
  }

  onItemNavChange(event: any) {
    if (event.nextId === 10 && this.model.id && !this.itemHistoryLoaded) {
      this.getItemHistory();
    }
  }

  getItemHistory(forceRefresh: boolean = false) {
    if (!this.model.id) return;

    this.itemHistoryLoading = true;
    this.apiService.get('items/getHistory/' + this.model.id)
      .subscribe(
        (data: any) => {
          if (data.status === 'success') {
            this.itemHistoryList = data.data || [];
            this.itemHistoryLoaded = true;
            this.applyItemHistoryFilter();
          } else {
            this.toastr.error(data.message || 'Failed to load item history', 'Error');
          }
          this.itemHistoryLoading = false;
        },
        (error) => {
          console.error('Error loading item history:', error);
          this.itemHistoryLoading = false;
        }
      );
  }

  applyItemHistoryFilter() {
    let list = [...this.itemHistoryList];

    if (this.itemHistoryFromDate) {
      const from = new Date(this.itemHistoryFromDate);
      list = list.filter(h => h.document_date && new Date(h.document_date) >= from);
    }

    if (this.itemHistoryToDate) {
      const to = new Date(this.itemHistoryToDate);
      to.setHours(23, 59, 59, 999);
      list = list.filter(h => h.document_date && new Date(h.document_date) <= to);
    }

    if (this.itemHistoryDocType) {
      list = list.filter(h => h.doc_type === this.itemHistoryDocType);
    }

    if (this.itemHistoryWarehouseId) {
      list = list.filter(h => h.warehouse_id == this.itemHistoryWarehouseId);
    }

    let runningStock = 0;
    this.filteredItemHistoryList = list.map(h => {
      runningStock += (h.qty_in || 0) - (h.qty_out || 0);
      return { ...h, running_stock: runningStock };
    });
  }

  clearItemHistoryFilter() {
    this.itemHistoryFromDate = '';
    this.itemHistoryToDate = '';
    this.itemHistoryDocType = '';
    this.itemHistoryWarehouseId = '';
    this.applyItemHistoryFilter();
  }

  getItemTotalQtyIn(): number {
    return (this.filteredItemHistoryList || []).reduce((sum, h) => sum + (h.qty_in || 0), 0);
  }

  getItemTotalQtyOut(): number {
    return (this.filteredItemHistoryList || []).reduce((sum, h) => sum + (h.qty_out || 0), 0);
  }

  getItemClosingStock(): number {
    const list = this.filteredItemHistoryList || [];
    return list.length ? list[list.length - 1].running_stock : 0;
  }

  getItemDocBadgeClass(docType: string): string {
    if (!docType) return 'badge-default';
    if (docType.includes('Material Issue')) return 'badge-material-issue';
    if (docType.includes('Material Receipt')) return 'badge-material-receipt';
    if (docType.includes('Purchase Credit Memo')) return 'badge-purchase';
    if (docType.includes('Purchase')) return 'badge-purchase';
    if (docType.includes('Sales Credit Memo')) return 'badge-sales';
    if (docType.includes('Sales Delivery')) return 'badge-sales';
    if (docType.includes('Sales')) return 'badge-sales';
    return 'badge-default';
  }

  getItemStatusBadgeClass(status: string): string {
    if (!status) return 'badge-default';
    const s = status.toLowerCase();
    if (s.includes('open') || s.includes('pending')) return 'status-open';
    if (s.includes('closed') || s.includes('completed') || s.includes('posted')) return 'status-closed';
    if (s.includes('cancelled') || s.includes('void')) return 'status-cancelled';
    return 'badge-default';
  }

  viewItemHistoryDocument(h: any): void {
    if (!h || !h.doc_type || !h.doc_id) return;

    const docTypeMap: { [key: string]: string } = {
      'Material Issue': 'Material Issue',
      'Material Receipt': 'Material Receipt',
      'Purchase Order (GRPO)': 'Purchase Receipt',
      'Purchase Credit Memo': 'Purchase Credit Memo',
      'Sales Delivery': 'Sales Delivery',
      'Sales Credit Memo': 'Sales Credit Memo',
    };

    const viewerDocType = docTypeMap[h.doc_type] || h.doc_type;
    this.modalService.viewDocument(viewerDocType, h.doc_id);
  }

  back() {
    this.router.navigateByUrl('masters/items');
  }
}
