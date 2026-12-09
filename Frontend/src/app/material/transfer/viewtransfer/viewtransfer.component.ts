import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';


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
import { FinduserComponent } from 'src/app/masters/users/finduser/finduser.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { AlertService } from 'src/app/_services/alert.service';
import { ViewjournalComponent } from 'src/app/finance/journal-entry/viewjournal/viewjournal.component';
import { AddcaComponent } from 'src/app/masters/accounts/addca/addca.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

@Component({
  selector: 'app-viewtransfer',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './viewtransfer.component.html',
  styleUrl: './viewtransfer.component.scss'
})
export class ViewtransferComponent {
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  fileUrl = DattaConfig.fileUrl;
  types = "material_transfer";
  title: any = "Add Material Transfer";
  model: any = {
    status: 'Open', vendor_id: '',
    journal_remarks: 'Material Transfer -',
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: ''
    }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() document_id: any = '';
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }> = [];
  contextMainMenuOptions: Array<{ label: string; action: string }> = [];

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
  cost_center_list: any = [];
  uom_group_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  cost_center_id = 3;
  grandTotal: any;
  item_list: any;
  tax_group_list: any;
  branch_list: any;
  department_list: any;
  warehouse_list: any;
  price_list: any;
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
    private alertService: AlertService,
     public activeModal: NgbActiveModal,
     private contextMenuService: ContextmenuService,
  ) { }

  ngOnInit() {

      this.getDropdownData();

      if (this.document_id != "") {

        this.title = "View Material Transfer";
        this.editMode = false;
        this.btnName = "Update";
        this.getItemData(this.document_id);

      }

  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('material_transfer', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('material_transfer', this.model);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntry(this, 'materialtransfer', this.model.id, () => { });
        break;
      case 'close':
        this.modalService.closeEntry(this, 'materialtransfer', this.model.id, () => { });
        break;
    }
  }
  
  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    if (!item_id) {
      return '';
    }
    if (!this.item_list || this.item_list.length === 0) {
      return 'Item list is empty';
    }
    const uom = this.item_list.find(item => item.id === item_id);
    return uom ? uom.name : 'Item not found';
  }

   

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

 

  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
  }


  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);

    // Handle year increment if month addition crosses year boundary
    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }

    return d.toISOString().slice(0, 10);
  }



  getNextItem() {
    this.apiService.get('materialtransfer/getNextItem')
      .subscribe(
        data => {
          this.model.transfer_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('materialtransfer/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.initializeContextMenus();
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.price_list = dataList?.price_list;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.branch_list = dataList?.branch_list;
          this.department_list = dataList?.department_list;
          this.warehouse_list = dataList?.warehouse_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }
 

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }
 
  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;

  }
  setDefaultContactPerson(): void {
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    this.closeModal();
  }

  
  viewItemsDetails(item) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let viewcomp: any = AddcaComponent;

    const modalRef = this.mService.open(viewcomp, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item.inventory_account_id;
  }

  viewJournal(journal_id: any) {
    // const modalOptions = {
    //   // backdrop: 'static',
    //   keyboard: false,
    //   size: 'xl'
    // };
    // const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.receipt_id = journal_id;
      this.modalService.viewDocument('Journal Entry', journal_id);
  }

  viewDocument(document_id: any) {
    this.modalService.viewDocument('Tanker Fuel Transfer', document_id);
  }

  closeModal() {
    this.activeModal.close();
  }
}

