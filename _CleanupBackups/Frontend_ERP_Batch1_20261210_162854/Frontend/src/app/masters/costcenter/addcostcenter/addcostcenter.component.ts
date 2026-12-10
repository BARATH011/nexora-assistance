import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';


import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LocationComponent } from '../../location/location.component';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { StatesComponent } from '../../states/states.component';
import { TreeNode } from 'src/app/_interface/tree-node';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { CostcenterComponent } from '../costcenter.component';
import { CostcentertypeComponent } from '../costcentertype/costcentertype.component';
import { FindempComponent } from '../../employees/findemp/findemp.component';
import { CostcentercategoryComponent } from '../costcentercategory/costcentercategory.component';
@Component({
  selector: 'app-addcostcenter',

  templateUrl: './addcostcenter.component.html',
  styleUrl: './addcostcenter.component.scss'
})
export class AddcostcenterComponent {

  fileUrl = DattaConfig.fileUrl;
  types = "items";
  title: any = "Add WareHouse";
  model: any = {
    id: '',
    name: '',
    cost_center: '',
    is_active: 1,
    costcenter_type_id:'',
    costcenter_category_id:'',
    owner: { id: '', first_name: '', last_name: '', name:'' }
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = {
    id: '',
    name: '',
    sort_code:'',
    cost_center: '',
    is_active: 1,
    costcenter_type_id:'',
    costcenter_category_id:'',
    owner: { name:''}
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
  owner_list: any = [];
  dimension_list: any = [{ id: 1, name: "Dimension 1" }];
  costcenter_type_list: any = [];
  btnName: any;
  costcenter_category_list: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: CostcenterComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    public activeModal: NgbActiveModal,
  ) { }

  ngOnInit() {
    console.log("branchId:", this.itemId);
    this.getDropdownData();
    if (this.itemId?.id == "") {
      this.title = "Add Cost Center";
      this.btnName = "Save";
    }
    else {
      this.title = "Edit Cost Center";
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
      // setTimeout(() => {
      //   this.selectCountry(this.model.country_id);
      // }, 2000);
    }

   
    // this.warehouseService.getLocationList().subscribe(dataList => {
    //   this.owner_list = dataList;
    //   //console.log("location_list:", this.owner_list);
    // });
    this.warehouseService.getCostcentertypeList().subscribe(dataList1 => {
      this.costcenter_type_list = dataList1;
      console.log("costcenter_type_list:", dataList1);
    });
    this.masterService.getCCCategoryDataList().subscribe(dataList => {
      this.costcenter_category_list = dataList;
      console.log("costcenter_category_list:", dataList);
    });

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
    this.apiService.get('costcenter/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.owner = this.model.owner || { id: '', first_name: '', last_name: '' }
        }
      );
  }

  getDropdownData() {
    this.apiService.get('costcenter/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.costcenter_category_list = dataList?.costcenter_category_list;
          this.costcenter_type_list = dataList?.costcenter_type_list;

          this.owner_list = dataList?.user_list;
          this.accounting_list = dataList?.accounting_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }

  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list?.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;

      }
    }
  }

  saveItem(model: any) {

    this.apiService.post('costcenter/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setCostcenterDataList(data.data);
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
    this.apiService.post('costcenter/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setCostcenterDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  openAddCCCategoryModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(CostcentercategoryComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  openAddCCtypeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(CostcentertypeComponent, modalOptions);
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
}
