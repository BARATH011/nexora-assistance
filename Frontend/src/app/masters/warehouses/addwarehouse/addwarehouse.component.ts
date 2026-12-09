import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { WarehousesComponent } from '../warehouses.component';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LocationComponent } from '../../location/location.component';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { StatesComponent } from '../../states/states.component';
import { TreeNode } from 'src/app/_interface/tree-node';
import { FindcaComponent } from '../../accounts/findca/findca.component';

@Component({
  selector: 'app-addwarehouse',

  templateUrl: './addwarehouse.component.html',
  styleUrl: './addwarehouse.component.scss'
})
export class AddwarehouseComponent implements OnInit, OnDestroy {

  fileUrl = DattaConfig.fileUrl;
  types = "items";
  title: any = "Add WareHouse";
  model: any = {
    id: '',
    warehouse_code: '',
    warehouse_name: '',
    is_active: 1,
    is_restricted: false,
    accounts: []
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = {
    id: '',
    warehouse_code: '',
    warehouse_name: '',
    is_active: 1,
  };

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;

  state_list: any = [];
  errors: Array<string> = [];


  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  accountData: any;
  accounting_list: any;
  location_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  inventoryAccountingList: any[] = [];
  isAddMode: boolean = false;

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
    public activeModal: NgbActiveModal,
    private cdr: ChangeDetectorRef,
  ) { }

  ngOnInit() {
    console.log("warehouseId:", this.itemId);

    this.isAddMode = this.itemId?.id === "" || this.itemId?.id === undefined;

    if (this.isAddMode) {
      this.title = "Add Warehouses";
      this.btnName = "Save";
      this.loadInventoryAccountingList();
    } else {
      this.title = "Edit Warehouses";
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
      setTimeout(() => {
        this.selectCountry(this.model.country_id);
      }, 2000);
    }

    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe(dataList => {
      this.state_list = dataList;
    });
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  loadInventoryAccountingList() {
    this.apiService.get('warehouses/accounting/inventory-list')
      .subscribe(
        (data: any) => {
          if (data.status === 'success') {
            this.inventoryAccountingList = data.data;
            console.log('Inventory accounting list loaded for warehouse:', this.inventoryAccountingList);
            // If dropdown data already loaded, remap now
            if (this.accounting_list && this.accounting_list.length > 0) {
              this.mapInventoryAccountsToAccountingList();
            }
          }
        },
        error => {
          console.error('Error loading inventory accounting list:', error);
        }
      );
  }

  mapInventoryAccountsToAccountingList() {
    this.model.accounts = [...this.accounting_list];

    this.model.accounts.forEach(account => {
      const matchingInventoryAccount = this.inventoryAccountingList.find(
        inv => this.normalizeAccountType(inv.account_type) === this.normalizeAccountType(account.name)
      );

      if (matchingInventoryAccount && matchingInventoryAccount.account_no) {
        account.account_id = matchingInventoryAccount.id || matchingInventoryAccount.account_type_id;
        account.ca_account_id = matchingInventoryAccount.gl_account_id;
        account.account_no = matchingInventoryAccount.account_no;
        account.account_name = matchingInventoryAccount.account_name;
        account.gl_account_id = matchingInventoryAccount.gl_account_id;
        account.is_prefilled = true;
      }
    });

    console.log('Warehouse accounts mapped with inventory data:', this.model.accounts);
    this.cdr.detectChanges();
  }

  private normalizeAccountType(accountType: string): string {
    if (!accountType) return '';
    return accountType.trim().toLowerCase().replace(/\s+/g, ' ');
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
    let itemId = dataModel.id;

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  getItemData(item_id) {
    this.apiService.get('warehouses/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  getDropdownData() {
    this.apiService.get('warehouses/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.country_list = dataList?.country_list;

          this.location_list = dataList?.location_list;
          this.accounting_list = dataList?.accounting_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
          this.accounting_list.forEach(item => {
            item.account_id = item.id;
            item.account_no = '';
            item.account_name = '';
            item.id = '';
          });
          // Check if this.model.accounts is defined and an array
          if (!Array.isArray(this.model.accounts)) {
            this.model.accounts = [];
          }

          if (this.model.accounts.length === 0) {
            // In add mode, merge with inventory data if already loaded
            if (this.isAddMode && this.inventoryAccountingList.length > 0) {
              this.mapInventoryAccountsToAccountingList();
            } else {
              this.model.accounts = this.accounting_list;
            }
          }
        });
  }

  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;

      }
    }
  }

  saveItem(model: any) {

    this.apiService.post('warehouses/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('warehouses/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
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

  clearAccountSelection(index: number) {
    const account = this.model.accounts[index];

    if (account.is_prefilled) {
      this.toastr.warning('Cannot clear prefilled accounts from inventory', 'Warning');
      return;
    }

    const accountTypeId = account.account_id;
    const warehouseId = this.model.id;
    const accountDataForApi = { ...account };

    this.clearAccountLocally(index);

    if (warehouseId && warehouseId !== "" && accountDataForApi.ca_account_id && accountDataForApi.account_no) {
      this.removeAccountMapping(warehouseId, accountTypeId, accountDataForApi);
    } else {
      console.log('No API call needed - either add mode or no account was selected');
    }
  }

  clearAccountLocally(index: number) {
    this.model.accounts[index].ca_account_id = null;
    this.model.accounts[index].gl_account_id = null;
    this.model.accounts[index].account_no = '';
    this.model.accounts[index].account_name = '';
    this.model.accounts[index].is_prefilled = false;
    setTimeout(() => { this.cdr.detectChanges(); }, 0);
  }

  removeAccountMapping(warehouseId: string, accountTypeId: string, accountData: any) {
    this.loading = true;
    const glAccountId = accountData.gl_account_id || accountData.ca_account_id;
    const requestData = {
      item_group_id: warehouseId,
      account_type_id: accountTypeId,
      ca_account_id: accountData.ca_account_id,
      gl_account_id: glAccountId,
      account_no: accountData.account_no,
      account_name: accountData.account_name
    };

    this.apiService.post('warehouses/accounting/remove', requestData)
      .subscribe(
        (data: any) => {
          if (data.status === 'success') {
            this.toastr.success(data.message || 'Account mapping removed successfully', 'Success');
          } else {
            this.toastr.error(data.message || 'Failed to remove account mapping', 'Error');
          }
          this.loading = false;
        },
        error => {
          console.error('Error removing account mapping:', error);
          if (error.status !== 404) {
            this.toastr.error('Failed to remove account mapping', 'Error');
          }
          this.loading = false;
        }
      );
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.accounts[index].ca_account_id = item.id;
        this.model.accounts[index].account_no = item.account_no;
        this.model.accounts[index].account_name = item.account_name;
        console.log('accounts:' + JSON.stringify(this.model.accounts));
        modalRef.close();
      });
    }
  }
}
