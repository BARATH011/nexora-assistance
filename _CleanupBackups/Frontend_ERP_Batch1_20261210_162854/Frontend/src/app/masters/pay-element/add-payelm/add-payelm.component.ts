import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, OnInit, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';

import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FinditemComponent } from '../../items/finditem/finditem.component';
import { FindcaComponent } from '../../accounts/findca/findca.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UserAccessService } from 'src/app/_services/user-access.service';

interface PayElementCategories {
  [key: string]: string[];
}

@Component({
  selector: 'app-add-payelm',
  // standalone: true,
  // imports: [],
  templateUrl: './add-payelm.component.html',
  styleUrl: './add-payelm.component.scss'
})
export class AddPayelmComponent implements OnInit {


  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  // title: any = "Add Pay Elements";
  model: any = {
    code: '',
    name: '',
    paid_category_id: '',
    is_fixed: false,
    is_active: 1,
    accounts: []
  };
  btnName: any;
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = {
    id: "", code: '',
    name: '',
    type: 'Additions',
    paid_category_id: 'Monthly',
    staff_account_id: '',
    staff_account_no: '',
    labour_account_id: '',
    labour_account_no: '',
    is_fixed: false,
    is_active: 1,
  };
  // @Output() saveItem = new EventEmitter<any>();
  // @Output() updateItem = new EventEmitter<any>();
  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;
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
  // type_pay_element_list: PayElementCategories = {
  //   'Additions': ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15'],
  //   'Deductions': ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'D14', 'D15']
  // };
  type_pay_element_list: any = {};
  pay_element_list: any = [];
  paid_category_list: any = ['Monthly', 'Annually'];
  searchIconActive: boolean;
  type_list: any = ['Additions', 'Deductions'];
  // private menuId = 112; // The ID for this menu
  public userPermissions: any = {};
  existElement: any = [];
  readonlyFlg: boolean = false;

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
    private userAccessService: UserAccessService
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
    this.getDropdownData();
    if (this.itemId?.id == "") {
      this.getNextItem();
      // this.title = "Add " + this.title;
      this.btnName = "Save";
      this.readonlyFlg = false;
    }
    else {
      this.readonlyFlg = true;
      // this.title = "Edit " + this.title;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
    }
    this.model = this.itemId;
    setTimeout(() => {
      this.changeType();
    }, 1000)

  }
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
    this.apiService.get('payelements/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          //this.model.selected_whse = [];
          this.model.is_fixed = this.model.is_fixed ?? false;

        }
      );
  }

  saveItem(model: any) {

    this.apiService.post('payelements/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();

            this.masterService.setDataList(data.data);
            this.modalService.close();


          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('payelements/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.type_pay_element_list = dataList?.type_pay_element_list;
          // this.country_list = dataList?.country_list;
          const pay_element_list = this.type_pay_element_list[this.model.type] || [];
          this.pay_element_list = pay_element_list;

        });
  }


  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }
  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "labour_accounts" || type == "staff_accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //this.model.accounts[index].account_id = this.model.accounts[index].id;
        if (type == "labour_accounts") {
          this.model.labour_account_id = item.id;
          this.model.labour_account_no = item.account_no;
        }
        else if (type == "staff_accounts") {
          this.model.staff_account_id = item.id;
          this.model.staff_account_no = item.account_no;

        }

        modalRef.close();
      });
    }
  }

  changeType() {
    const pay_element_list = this.type_pay_element_list[this.model.type] || [];
    this.pay_element_list = pay_element_list.filter(item => !this.existElement.includes(item));
  }

  getNextItem() {

    this.apiService.get('payelements/getNextItem')
      .subscribe(
        data => {
          this.model.code = data.data;
          this.existElement = data.existElement;
          const pay_element_list = this.type_pay_element_list[this.model.type] || [];
          this.pay_element_list = pay_element_list.filter(item => !this.existElement.includes(item));
        }
      );
  }
}
