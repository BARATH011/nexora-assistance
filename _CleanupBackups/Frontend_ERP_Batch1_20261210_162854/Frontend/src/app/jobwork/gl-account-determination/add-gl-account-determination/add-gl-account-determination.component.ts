import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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

import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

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
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: []
    // items: [{
    //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
    //   discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    // }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = { id: '' };

  @Input() state: any;
  // @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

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
  btnName: any;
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
  indent_type_list: any = ["Work Order", "Monthly Plan"];
  color_code_list: any = [];
  //iconButtonConfig: { name: string; action: string }[];

  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: any;

  login_user: any;
  disableCompany: boolean;
  default_tax_code: string;
  pagetitle: any;
  @Output() selectedWarehouse = new EventEmitter<any>();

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
  ) {
    this.default_tax_code = this.tabService.getDefaultTaxCode();
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

 back() {
    //  this.router.navigateByUrl('productions/mr-production');
    this.tabService.back('productions/mr-production', this.tabId);
  }


    toggleItemsSelected(event: any, item: any) {

    this.model.items.forEach(warehouse => {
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
    const itemsLength = this.model.items.length;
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

    openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
  }

    send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    let alert_flg = 0;
    this.model.items.forEach((item: any) => {
      let Balance_qty = parseFloat(item.Balance_qty);
      let indent_qty = parseFloat(item.indent_qty);

      if (Balance_qty < indent_qty) {
        alert_flg = 1;
      }
    })

    if (alert_flg) {
      this.alertService.showAlert("Warning!", `Indent Qty is less than or equal to Balance Qty.`, "warning");
      return;
    }

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }


    saveItem(model: any) {

    this.apiService.post('productionindent/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setproductionIdentDataList(data.data);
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
    this.apiService.post('productionindent/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setproductionIdentDataList(data.data);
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
            url_str = 'productionindent/deleteItem/' + item_id;
            this.model.items.splice(index, 1);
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
          // this.model.items = [...this.model.items];
          // this.updateGrandTotal();

        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }


}
