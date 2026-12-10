// import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
// import { NgForm } from '@angular/forms';
// import { ActivatedRoute, Router } from '@angular/router';
// import { ApiService } from 'src/app/_services/api.service';
// import { ModalService } from 'src/app/_services/modal.service';
// import { ItemgroupComponent } from '../itemgroup.component';
// import { ToastrService } from 'ngx-toastr';
// import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
// import { FinditemComponent } from '../../items/finditem/finditem.component';
// import { FindcaComponent } from '../../accounts/findca/findca.component';
// import { MasterdataService } from 'src/app/_services/masterdata.service';
// import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
// import { DecimalPipe } from '@angular/common';

// @Component({
//   selector: 'app-additemgroup',

//   templateUrl: './additemgroup.component.html',
//   styleUrl: './additemgroup.component.scss',
//     providers: [DecimalPipe, NumberFormatPipe]
// })
// export class AdditemgroupComponent {
//   // title: any = "Add Item Group";
//   @Input('title') title!: string;
//   model: any = {
//     name: '',
//     is_active: 1,
//     accounts: []
//   };
//   btnName: any;
//   loading = false;
//   returnUrl: string | undefined;
//   @Input() branchList: any[];
//   @Input() itemId: any = { id: "", is_active: 1, accounts: [] };
//   // @Output() saveItem = new EventEmitter<any>();
//   // @Output() updateItem = new EventEmitter<any>();
//   branchComonent: any;
//   @ViewChild('f') ngForm: NgForm;
//   country_list: any;
//   location_list: any;
//   accounting_list: any;
//   order_intervals_list: any;
//   uom_group_list: any;
//   procurement_method_list: any;
//   valuation_method_list: any;
//   planning_method_list: any;
//   issue_method_list: any;
//   gl_accounts_list: any;
//   uom_groups_list: any;
//   searchIconActive: boolean;
//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private modalService: ModalService,
//     private apiService: ApiService,
//     private mService: NgbModal,
//     private cdr: ChangeDetectorRef,
//     private zone: NgZone,
//     private toastr: ToastrService,
//     private masterService: MasterdataService,
//   ) { }

//   ngOnInit() {
//     console.log("branchId:", this.itemId);
//     if (this.itemId?.id == "") {
//       //this.title = "Add Item Group";
//       this.btnName = "Save";
//     }
//     else {
//       // this.title = "Edit Item Group";
//       this.btnName = "Update";
//       this.getItemData(this.itemId?.id);
//     }
//     this.model = this.itemId;
//     this.getDropdownData();
//   }
//   send() { this.ngForm.onSubmit(undefined); }
//   saveBranchFormsubmit(f: NgForm) {
//     let dataModel = this.model;
//     console.log("dataModel:", dataModel)
//     let itemId = this.model.id;
//     if (itemId == "") {
//       this.saveItem(dataModel);
//     }
//     else {

//       this.updateItem(dataModel);
//     }


//   }

//   getItemData(item_id) {
//     this.apiService.get('itemgroup/' + item_id)
//       .subscribe(
//         data => {
//           this.model = data.data;
//           //this.model.selected_whse = [];
//         }
//       );
//   }

//   saveItem(model: any) {

//     this.apiService.post('itemgroup/add', model)
//       .subscribe(
//         data => {
//           if (data.status == "success") {
//             this.toastr.success(data.message, 'Success');
//             // this.getAll();

//             this.masterService.setDataList(data.data);
//             this.modalService.close();


//           }
//           else {
//             this.toastr.error(data.message, 'Error');
//           }
//         });

//   }

//   updateItem(model: any) {

//     let itemId = model.id;
//     this.apiService.post('itemgroup/update/' + itemId, model)
//       .subscribe(
//         data => {
//           if (data.status == "success") {
//             this.toastr.success(data.message, 'Success');
//             this.masterService.setDataList(data.data);
//             this.modalService.close();

//           } else {
//             this.toastr.error(data.message, 'Error');
//           }
//         });
//   }

//   getDropdownData() {
//     this.apiService.get('items/getDropdownData')
//       .subscribe(
//         data => {
//           //  console.log(data.message);
//           var dataList = data.data;

//           this.country_list = dataList?.country_list;

//           this.location_list = dataList?.location_list;
//           this.accounting_list = dataList?.accounting_list;
//           this.order_intervals_list = dataList?.order_intervals_list;
//           this.planning_method_list = dataList?.planning_method_list,
//             this.procurement_method_list = dataList?.procurement_method_list,
//             this.issue_method_list = dataList?.issue_method_list;
//           this.gl_accounts_list = dataList?.gl_accounts_list;
//           this.valuation_method_list = dataList?.valuation_method_list;
//           this.uom_groups_list = dataList?.uom_groups_list;

//           this.accounting_list.forEach(item => {
//             item.account_id = item.id;
//             item.account_no = '';
//             item.account_name = '';
//             item.id = '';
//           });
//           // Check if this.model.accounts is defined and an array
//           if (!Array.isArray(this.model.accounts)) {
//             this.model.accounts = [];
//           }

//           if (this.model.accounts.length === 0) {
//             this.model.accounts = this.accounting_list;
//           }

//           //  console.log('this.country_list:'+JSON.stringify(this.model.accounts));
//         });
//   }


//   toggleSearchIcon(active: boolean) {
//     this.searchIconActive = active;
//   }

//   openAddModal(type: string, index: any = ''): void {
//     let modalOptions: NgbModalOptions = {
//       // backdrop: 'static',
//       keyboard: false,
//       size: 'lg'
//     };
//     let modalRef: any;
//     if (type == "accounts") {
//       modalRef = this.mService.open(FindcaComponent, modalOptions);
//       // modalRef.componentInstance.item_listed = 3; //purchase item
//       modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
//         // Check if warehouse with the same id already exists in selected_whse
//         //this.model.accounts[index].account_id = this.model.accounts[index].id;
//         this.model.accounts[index].ca_account_id = item.id;
//         this.model.accounts[index].account_no = item.account_no;
//         this.model.accounts[index].account_name = item.account_name;
//         //this.model.accounts[index].id = '';
//         console.log('this.country_list:' + JSON.stringify(this.model.accounts));
//         modalRef.close();
//       });
//     }
//   }
// }


import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindcaComponent } from '../../accounts/findca/findca.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-additemgroup',
  templateUrl: './additemgroup.component.html',
  styleUrl: './additemgroup.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AdditemgroupComponent implements OnInit, OnDestroy {
  @Input('title') title!: string;
  model: any = {
    name: '',
    is_active: 1,
    accounts: []
  };

  isAddMode: boolean = false;
  btnName: any;
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", is_active: 1, accounts: [] };
  @ViewChild('f') ngForm: NgForm;

  inventoryAccountingList: any[] = [];

  country_list: any;
  location_list: any;
  accounting_list: any;
  order_intervals_list: any;
  uom_group_list: any;
  procurement_method_list: any;
  valuation_method_list: any;
  planning_method_list: any;
  issue_method_list: any;
  gl_accounts_list: any;
  uom_groups_list: any;
  searchIconActive: boolean;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);

    this.isAddMode = this.itemId?.id === "" || this.itemId?.id === undefined;

    if (this.isAddMode) {
      this.btnName = "Save";
      // Load inventory accounting list ONLY in add mode
      this.loadInventoryAccountingList();
    } else {
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
    }

    this.model = this.itemId;
    this.getDropdownData();
  }

  ngOnDestroy() {
    // Cleanup if needed
  }

  // Method to load inventory accounting list
  loadInventoryAccountingList() {
    this.apiService.get('itemgroup/accounting/inventory-list')
      .subscribe(
        (data: any) => {
          if (data.status === 'success') {
            this.inventoryAccountingList = data.data;
            console.log('Inventory accounting list loaded:', this.inventoryAccountingList);
          }
        },
        error => {
          console.error('Error loading inventory accounting list:', error);
          // Don't show error toastr, just log it silently
        }
      );
  }

  // Modified getDropdownData to conditionally load data
  // getDropdownData() {
  //   this.apiService.get('items/getDropdownData')
  //     .subscribe(
  //       data => {
  //         var dataList = data.data;

  //         this.country_list = dataList?.country_list;
  //         this.location_list = dataList?.location_list;
  //         this.accounting_list = dataList?.accounting_list;
  //         this.order_intervals_list = dataList?.order_intervals_list;
  //         this.planning_method_list = dataList?.planning_method_list;
  //         this.procurement_method_list = dataList?.procurement_method_list;
  //         this.issue_method_list = dataList?.issue_method_list;
  //         this.gl_accounts_list = dataList?.gl_accounts_list;
  //         this.valuation_method_list = dataList?.valuation_method_list;
  //         this.uom_groups_list = dataList?.uom_groups_list;

  //         // Process accounting list
  //         this.accounting_list.forEach(item => {
  //           item.account_id = item.id;
  //           item.account_no = '';
  //           item.account_name = '';
  //           item.id = '';
  //         });

  //         // Initialize accounts array if needed
  //         if (!Array.isArray(this.model.accounts)) {
  //           this.model.accounts = [];
  //         }

  //         // If we're in add mode AND have inventory data, merge it
  //         if (this.isAddMode && this.inventoryAccountingList.length > 0) {
  //           this.mapInventoryAccountsToAccountingList();
  //         } else {
  //           // Use regular accounting list
  //           if (this.model.accounts.length === 0) {
  //             this.model.accounts = [...this.accounting_list];
  //           }
  //         }

  //         this.cdr.detectChanges();
  //       },
  //       error => {
  //         console.error('Error loading dropdown data:', error);
  //         this.toastr.error('Failed to load dropdown data', 'Error');
  //       }
  //     );
  // }

  // Modified getDropdownData to conditionally load data
getDropdownData() {
  this.apiService.get('items/getDropdownData')
    .subscribe(
      data => {
        var dataList = data.data;

        this.country_list = dataList?.country_list;
        this.location_list = dataList?.location_list;
        this.accounting_list = dataList?.accounting_list;
        this.order_intervals_list = dataList?.order_intervals_list;
        this.planning_method_list = dataList?.planning_method_list;
        this.procurement_method_list = dataList?.procurement_method_list;
        this.issue_method_list = dataList?.issue_method_list;
        this.gl_accounts_list = dataList?.gl_accounts_list;
        this.valuation_method_list = dataList?.valuation_method_list;
        this.uom_groups_list = dataList?.uom_groups_list;

        // Process accounting list
        this.accounting_list.forEach(item => {
          item.account_id = item.id;
          item.account_no = '';
          item.account_name = '';
          item.id = '';
        });

        // Initialize accounts array if needed
        if (!Array.isArray(this.model.accounts)) {
          this.model.accounts = [];
        }

        // If we're in add mode AND have inventory data, merge it
        if (this.isAddMode && this.inventoryAccountingList.length > 0) {
          this.mapInventoryAccountsToAccountingList();
        } else {
          // Use regular accounting list
          if (this.model.accounts.length === 0) {
            this.model.accounts = [...this.accounting_list];
          }
        }

        // ***** ADD THIS SORTING CODE HERE *****
        // Sort model.accounts by sort_order
        this.model.accounts.sort((a, b) => {
          const orderA = a.sort_order !== undefined ? a.sort_order : 999;
          const orderB = b.sort_order !== undefined ? b.sort_order : 999;
          return orderA - orderB;
        });
        // ***** END OF SORTING CODE *****

        this.cdr.detectChanges();
      },
      error => {
        console.error('Error loading dropdown data:', error);
        this.toastr.error('Failed to load dropdown data', 'Error');
      }
    );
}

  // Method to map inventory accounts to accounting list
  mapInventoryAccountsToAccountingList() {
    // First, copy the accounting list
    this.model.accounts = [...this.accounting_list];

    // Map each accounting entry with corresponding inventory account
    this.model.accounts.forEach(account => {
      // Find matching inventory account by account type name
      const matchingInventoryAccount = this.inventoryAccountingList.find(
        inv => this.normalizeAccountType(inv.account_type) === this.normalizeAccountType(account.name)
      );

      if (matchingInventoryAccount && matchingInventoryAccount.account_no) {
        // Update the account with inventory account details
        account.account_id = matchingInventoryAccount.id || matchingInventoryAccount.account_type_id;
        account.ca_account_id = matchingInventoryAccount.gl_account_id;
        account.account_no = matchingInventoryAccount.account_no;
        account.account_name = matchingInventoryAccount.account_name;
        account.gl_account_id = matchingInventoryAccount.gl_account_id;
        account.is_prefilled = true; // Flag to indicate it was auto-filled
      }
    });

    console.log('Mapped accounts with inventory data:', this.model.accounts);
  }

  // Helper method to normalize account type names for matching
  private normalizeAccountType(accountType: string): string {
    if (!accountType) return '';
    // Remove extra spaces and convert to lowercase for comparison
    return accountType.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  // Rest of your existing methods...
  send() { this.ngForm.onSubmit(undefined); }

  saveBranchFormsubmit(f: NgForm) {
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

  getItemData(item_id) {
    this.apiService.get('itemgroup/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
            if (this.model.accounts && Array.isArray(this.model.accounts)) {
          this.model.accounts.sort((a, b) => {
            const orderA = a.sort_order !== undefined ? a.sort_order : 999;
            const orderB = b.sort_order !== undefined ? b.sort_order : 999;
            return orderA - orderB;
          });
        }
        },
        error => {
          console.error('Error loading item data:', error);
          this.toastr.error('Failed to load item data', 'Error');
        }
      );
  }

  saveItem(model: any) {
    this.apiService.post('itemgroup/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.modalService.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          console.error('Error saving item:', error);
          this.toastr.error('Failed to save item', 'Error');
        }
      );
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('itemgroup/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          console.error('Error updating item:', error);
          this.toastr.error('Failed to update item', 'Error');
        }
      );
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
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
        this.model.accounts[index].gl_account_id = item.id;

        modalRef.close();
      });
    }
  }
clearAccountSelection(index: number) {
  const account = this.model.accounts[index];



  if (account.is_prefilled) {
    this.toastr.warning('Cannot clear prefilled accounts from inventory', 'Warning');
    return;
  }

  const accountTypeId = account.account_id;
  const itemGroupId = this.model.id;


  const accountDataForApi = { ...account };

  this.clearAccountLocally(index);


  if (itemGroupId && itemGroupId !== "" && accountDataForApi.ca_account_id && accountDataForApi.account_no) {


    this.removeAccountMapping(itemGroupId, accountTypeId, accountDataForApi);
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



  setTimeout(() => {
    this.cdr.detectChanges();
  }, 0);
}


removeAccountMapping(itemGroupId: string, accountTypeId: string, accountData: any) {
  this.loading = true;


  const glAccountId = accountData.gl_account_id || accountData.ca_account_id;

  const requestData = {
    item_group_id: itemGroupId,
    account_type_id: accountTypeId,
    ca_account_id: accountData.ca_account_id,
    gl_account_id: glAccountId,
    account_no: accountData.account_no,
    account_name: accountData.account_name
  };

  console.log('Sending removal request:', requestData);

  this.apiService.post('itemgroup/accounting/remove', requestData)
    .subscribe(
      (data: any) => {
        if (data.status === 'success') {
          this.toastr.success(data.message || 'Account mapping removed successfully', 'Success');

          if (this.isAddMode) {
            this.loadInventoryAccountingList();
          }
        } else {
          this.toastr.error(data.message || 'Failed to remove account mapping', 'Error');
        }
        this.loading = false;
      },
      error => {
        console.error('Error removing account mapping:', error);

        if (error.status !== 404) {
          this.toastr.error('Failed to remove account mapping', 'Error');
        } else {
          console.warn('API endpoint not found (404), but account was cleared locally');
        }
        this.loading = false;
      }
    );
}
}
