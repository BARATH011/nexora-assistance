import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm, FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';


import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LocationComponent } from '../../location/location.component';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { StatesComponent } from '../../states/states.component';
import { TreeNode } from 'src/app/_interface/tree-node';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { FindempComponent } from '../../employees/findemp/findemp.component';
import { TaxgroupComponent } from '../taxgroup.component';
import { FindcaComponent } from '../../accounts/findca/findca.component';
@Component({
  selector: 'app-addtaxgroup',

  templateUrl: './addtaxgroup.component.html',
  styleUrl: './addtaxgroup.component.scss'
})
export class AddtaxgroupComponent {

  searchIconActive: boolean = false;

  fileUrl = DattaConfig.fileUrl;
  types = "items";
  title: any = "Add Tax Group";
  model: any = {
    id: '',
    name: '',
    category: 'Input Tax',
    rate_percentage: '',
    effective_from: '',
    is_active: 1,
    // input_gl_account_id: '',
    // input_gl_account_no: '',
    // output_gl_account_id: '',
    // output_gl_account_no: '',
    tax_group_details: []
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: number | string;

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
  owner_list: any = [];
  dimension_list: any = [{ id: 1, name: "Dimension 1" }];
  category_list: any = [
    // { id: 'Input Tax', name: "Input Tax" },
    // { id: 'Output Tax', name: "Output Tax" },
    { id: 'GST', name: "GST" },
    { id: 'IGST', name: "IGST" },
  ];
  costcenter_type_list: any = [];
  btnName: any;
  tax_group_details: any = []
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: TaxgroupComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    public activeModal: NgbActiveModal,
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    if (this.itemId == "") {
      this.title = "Add Tax Groups";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit Tax Groups";
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.itemId);

    }

    // this.getDropdownData();
    // this.warehouseService.getLocationList().subscribe(dataList => {
    //   this.owner_list = dataList;
    //   console.log("location_list:", this.owner_list);
    // });
    // this.warehouseService.getCostcentertypeList().subscribe(dataList => {
    //   this.costcenter_type_list = dataList;
    //   //console.log("state_list:", this.state_list);
    // });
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


  getItemData(item_id) {
    this.apiService.get('taxgroups/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  getDropdownData() {
    this.apiService.get('taxgroups/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.costcenter_type_list = dataList?.costcenter_type_list;

          //this.owner_list = dataList?.user_list;
          //this.accounting_list = dataList?.accounting_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }


  saveItem(model: any) {

    this.apiService.post('taxgroups/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setTaxGroupDataList(data.data);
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
    this.apiService.post('taxgroups/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setTaxGroupDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  openAddCCtypeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open('', modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  openAddModal(type: string): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    if (type == "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.owner = item;
        this.model.owner_id = item.id;
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }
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

  toggleSearchIcon(active: boolean): void {
    this.searchIconActive = active;
  }

  openSearchGL(type: string, index: number): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(FindcaComponent, modalOptions);
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (type === 'sales_tax_account') {
        this.model.tax_group_details[index].sales_tax_account_id = item.id;
        this.model.tax_group_details[index].sales_tax_account = item.account_no;
      } else if (type === 'purchase_tax_account') {
        this.model.tax_group_details[index].purchase_tax_account_id = item.id;
        this.model.tax_group_details[index].purchase_tax_account = item.account_no;
      } else if (type === 'rcm_tax_account') {
        this.model.tax_group_details[index].rcm_tax_account_id = item.id;
        this.model.tax_group_details[index].rcm_tax_account = item.account_no;
      }
      modalRef.close();
    });
  }

  changeRate() {

    let rate_percent = this.model.rate_percentage / 2;
    this.model.tax_group_details.forEach(element => {
      if (element.tax_group === 'SGST' || element.tax_group === 'CGST') {
        element.rate_percentage = rate_percent;
      }
      else if (element.tax_group === 'IGST') {
        element.rate_percentage = this.model.rate_percentage;
      }

    });

  }

  changeCategory() {
    // Reset GL account fields when category changes

    if (this.model.category === 'GST') {
      let rate_percent = this.model.rate_percentage / 2;
      this.model.tax_group_details = [
        { id: '', tax_group: "SGST", rate_percentage: rate_percent, sales_tax_account_id: '', sales_tax_account: '', purchase_tax_account_id: '', purchase_tax_account: '', rcm_tax_account_id: '', rcm_tax_account: '' },
        { id: '', tax_group: "CGST", rate_percentage: rate_percent, sales_tax_account_id: '', sales_tax_account: '', purchase_tax_account_id: '', purchase_tax_account: '', rcm_tax_account_id: '', rcm_tax_account: '' },
      ];
    } else if (this.model.category === 'IGST') {
      let rate_percent = this.model.rate_percentage
      this.model.tax_group_details = [
        { id: '', tax_group: "IGST", rate_percentage: rate_percent, sales_tax_account_id: '', sales_tax_account: '', purchase_tax_account_id: '', purchase_tax_account: '', rcm_tax_account_id: '', rcm_tax_account: '' },
      ];
    }
  }

  clearSearchInput(tax: any, type: string): void {
    if (type === 'sales') {
      tax.sales_tax_account_id = '';
      tax.sales_tax_account = '';
    } else if (type === 'purchase') {
      tax.purchase_tax_account_id = '';
      tax.purchase_tax_account = '';
    } else if (type === 'rcm') {
      tax.rcm_tax_account_id = '';
      tax.rcm_tax_account = '';
    }

    // Optional: Trigger search or filter after clearing

  }
}
