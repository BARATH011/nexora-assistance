import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren,ChangeDetectorRef  } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';

import { MasterdataService } from 'src/app/_services/masterdata.service';

import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';

import { TreeNode } from 'src/app/_interface/tree-node';
import { LocationComponent } from 'src/app/masters/location/location.component';
import { StatesComponent } from 'src/app/masters/states/states.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { UserAccessService } from 'src/app/_services/user-access.service';

import { AlertService } from 'src/app/_services/alert.service';
import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { UsersService } from 'src/app/_services/users.service';

import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { LoadingService } from 'src/app/_services/loading.service';

import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';

@Component({
  selector: 'app-add-gl-account-determination',
   standalone: true,
    imports: [SharedModule],
  templateUrl: './add-gl-account-determination.component.html',
  styleUrl: './add-gl-account-determination.component.scss',
   providers: [DecimalPipe, NumberFormatPipe]
})
export class AddGlAccountDeterminationComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
    // { label: 'Edit', action: 'edit' },
    // { label: 'Relationship-Map', action: "openRelationshipMap" },
    //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
    //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
    { label: 'Delete', action: 'delete' }
  ];
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  // buttonConfig = {
  //   name: 'Back',
  //   onclickevent: () => this.back()
  // };

   iconButtonConfig = [
  //   {
  //     name: 'Print',
  //     onclickevent: () => this.printRecord()
  //   },
  //   {
  //     name: 'Excel',
  //     onclickevent: () => this.excelRecord()
  //   },
  //   // {
  //   //   name: 'Word',
  //   //   onclickevent: () => void()
  //   // },
  //   {
  //     name: 'PDF',
  //     onclickevent: () => this.viewReport()
  //   },

  //   {
  //     name: 'Find',
  //     onclickevent: () => this.findRecord()
  //   },
  //   {
  //     name: 'Add New',
  //     onclickevent: () => this.addNewRecord()
  //   },
  //   {
  //     name: 'First Record',
  //     onclickevent: () => this.firstRecord()
  //   },
  //   {
  //     name: 'Previous Record',
  //     onclickevent: () => this.previousRecord()
  //   },
  //   {
  //     name: 'Next Record',
  //     onclickevent: () => this.nextRecord()
  //   },

  //   {
  //     name: 'Last Record',
  //     onclickevent: () => this.lastRecord()
  //   },
  //   {
  //     name: 'Duplicate',
  //     onclickevent: () => this.duplicateRecord()
  //   },
  //   {
  //     name: 'Back',
  //     onclickevent: () => this.back()
  //   }
   ];


  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  price_list: any = [];
  bom_type_list: any = [
    { id: 'Assembly', name: 'Assembly' },
    { id: 'Production', name: 'Production' }
  ];
  fileUrl = DattaConfig.fileUrl;
  types = "production_indent";
  // title: any = "Add Production Indent";

  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = { id: '' };

  @Input() state: any;
  // @Input('itemId') itemId!: number;
@Input() tabId: any;

  @Input() title: any;
  @Input() menuId: any;

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
    ;
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  btnName: 'Save';
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  @Input() id: string = '';
  // id: any;
  contact_person_list: any;
  grandTotal: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  indent_for_list: any = [];
year_list: number[] = []; // Store years dynamically
  color_code_list: any = [];
  //iconButtonConfig: { name: string; action: string }[];

  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: any;
 dataList: any = [];
 selectedYear!: number;

 model: any = {
  year: '',
  sales: [],
  inventory: [],
  purchasing: [],
  general: []
};
  login_user: any;
  disableCompany: boolean;
  default_tax_code: string;
  pagetitle: any;
  @Output() selectedWarehouse = new EventEmitter<any>();
  isYearDisabled: boolean;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private tabService: TabService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private userService: UsersService,
        private loadingService: LoadingService,
        private cd: ChangeDetectorRef,
  ) {
    this.default_tax_code = this.tabService.getDefaultTaxCode();
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

ngOnInit() {
  // Load year list
  this.loadYearList();

  // Determine edit/add mode
  const selectedYear = this.masterService.selectedYear;
  if (selectedYear) {
    this.editMode = true;             // edit mode if year exists
    this.selectedYear = selectedYear; // pre-fill year
  } else {
    this.editMode = false;
    this.selectedYear = new Date().getFullYear(); // default year for add
  }

  // Disable select in edit mode
  this.isYearDisabled = this.editMode;

  // Load account type data for the selected year
  this.loadAccountType(this.selectedYear);

  this.cd.detectChanges(); // ensure UI updates
}

loadYearList() {
  const startYear = 2020;
  const currentYear = new Date().getFullYear();
  this.year_list = [];

  for (let year = startYear; year <= currentYear; year++) {
    this.year_list.push(year);
  }

  // Default selection in add mode
  if (!this.editMode) {
    this.selectedYear = currentYear;
  }

  console.log('Year list:', this.year_list);
  console.log('Selected year:', this.selectedYear);
}



loadAccountType(selectedYear?: number) {
  this.loadingService.show();

  let url = 'accounttype';
  if (selectedYear) {
    url += `?year=${selectedYear}`; // pass year to backend
  }

  this.apiService.get(url).subscribe(
    data => {
      this.dataList = data.data;

      // Filter by type name
      this.model.sales = this.dataList.filter(x => x.type_name.trim() === 'Sales');
      this.model.inventory = this.dataList.filter(x => x.type_name.trim() === 'Inventory');
      this.model.purchasing = this.dataList.filter(x => x.type_name.trim() === 'Purchasing');
      this.model.general = this.dataList.filter(x => x.type_name.trim() === 'General');

      // Set the year in model
      if (selectedYear) {
        this.model.year = selectedYear;
      }

      this.loadingService.hide();
      this.cd.detectChanges();
    },
    error => {
      this.loadingService.hide();
      this.toastr.error('Failed to fetch data.', 'Error');
      console.error(error);
    }
  );
}



openAccountReviseModal(){


}
 back() {
    //  this.router.navigateByUrl('productions/mr-production');
    this.tabService.back('masters/gl-account-determination', this.tabId);
  }


    toggleItemsSelected(event: any, item: any) {

    this.model.Sales.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }

  onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
    event.preventDefault();
    // console.log("right click")
    this.table_type = table_type;
    this.table_index = index;
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    //console.log("right click")
    this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }
   get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.Sales.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }
    toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }

   onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }
    onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);
    // Handle the option action (edit/delete/etc.)
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action

        this.deleteItem(item, this.table_index, this.table_type);


        break;


    }
  }
addInput(tab: keyof typeof this.model, item: any = null) {
  // Ensure all items in this tab have item_no filled
  const allItemsHaveIds = this.model[tab].every((x: any) => x.item_no != '');

  if (allItemsHaveIds) {
    this.model[tab].push({
      id: '',
      gl_account_id: '',
      account_no: '',
      account_name: ''
    });
  }
}

openAddModal(type: string, index: number): void {
  const modalRef: any = this.mService.open(FindcaComponent, {
    keyboard: false,
    size: 'lg'
  });

  // Pass type to modal if needed
  modalRef.componentInstance.type = type;

  // Subscribe to modal's selectedAccount emitter
  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    if (!item) return;

    // Determine which array to update based on type
    let targetArray: any[];
    switch (type) {
      case 'sales':
        targetArray = this.model.sales;
        break;
      case 'inventory':
        targetArray = this.model.inventory;
        break;
      case 'purchasing':
        targetArray = this.model.purchasing;
        break;
      case 'general':
        targetArray = this.model.general;
        break;
      default:
        return;
    }

    // Update the specific item in the array
    if (targetArray && targetArray[index]) {
      targetArray[index].gl_account_id = item.id ;
      targetArray[index].account_no = item.account_no;
      targetArray[index].account_name = item.account_name;

      // Also update the year if not set
      if (!targetArray[index].year && this.selectedYear) {
        targetArray[index].year = this.selectedYear;
      }
    }

    // Force change detection
    this.cd.detectChanges();

    // Close modal
    modalRef.close();
  });
}




    // send() { this.ngForm.onSubmit(undefined); }

    send() {
  this.saveFormsubmit(this.ngForm);
}

  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)

    let itemId = dataModel.id;
    this.saveItem(dataModel);

    // if (itemId == "" || itemId == undefined) {
    //   this.saveItem(dataModel);
    // }
    // else {

    //   this.updateItem(dataModel);
    // }


  }


    saveItem(model: any) {
// alert(1)
    this.apiService.post('glaccountdetermination/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setGlAccDeteDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('glaccountdetermination/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setGlAccDeteDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

    deleteItem(item: any, index: number, table_type: any): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {

          const item_id = item.id;
          let url_str: any;
          if (table_type == "items") {
            url_str = 'glaccountdetermination/deleteItem/' + item_id;
            this.model.Sales.splice(index, 1);
          }

          if (item_id != "" && item_id != undefined) {
            this.apiService.get(url_str)
              .subscribe(
                data => {
                  const response = data.data;
                  if (response.status == 'success') {
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                    ;
                  }
                  else {
                    this.alertService.showAlert('Warning!', response.message, 'error');
                  }
                }
              );
          }
          else if (item_id == undefined) {
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');

          }
          // Ensure change detection picks up the change
          // this.model.Sales = [...this.model.Sales];
          // this.updateGrandTotal();

        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }

}
