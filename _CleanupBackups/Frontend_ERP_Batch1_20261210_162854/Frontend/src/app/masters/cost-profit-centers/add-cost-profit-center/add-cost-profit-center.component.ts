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
import { FindempComponent } from '../../employees/findemp/findemp.component';
import { FindCostHeadComponent } from '../../cost-heads/find-cost-head/find-cost-head.component';
import { AlertService } from 'src/app/_services/alert.service';

@Component({
  selector: 'app-add-cost-profit-center',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-cost-profit-center.component.html',
  styleUrl: './add-cost-profit-center.component.scss'
})
export class AddCostProfitCenterComponent {

  fileUrl = DattaConfig.fileUrl;
  types = "items";
  //title: any = "Add WareHouse";
  model: any = {
    id: '',
    name: '',
    cost_type_id:'',
    cost_head_id: '',
    cost_head_name:'',
    is_active: 1,
    cost_center_code: '',
    sort_code: '',
    effective_from:'',
    owner: { id: '', first_name: '', last_name: '', name: '' }
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = {
    id: '',
    name: '',
    sort_code: '',
    cost_center: '',
    is_active: 1,
    costcenter_type_id: '',
    costcenter_category_id: '',
    owner: { name: '' }
  };

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;

  state_list: any = [];
  errors: Array<string> = [];
  @Input('title') title!: string;

  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  accountData: any;
  accounting_list: any;
  owner_list: any = [];
  dimension_list: any = [{ id: 1, name: "Dimension 1" }];
  cost_type_list: any[] = ['Cost Center', 'Profit Center', 'Both'];
  btnName: any;
  costcenter_category_list: any;
  cost_heads_list: any = [];
  searchIconActive: boolean;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private alertService: AlertService,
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
      //this.title = "Add Cost Center";
      this.btnName = "Save";
    }
    else {
      //  this.title = "Edit Cost Center";
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
      // setTimeout(() => {
      //   this.selectCountry(this.model.country_id);
      // }, 2000);
    }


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
    this.apiService.get('costprofitcenter/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.owner = this.model.owner || { id: '', first_name: '', last_name: '' }
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          // this.costcenter_category_list = dataList?.costcenter_category_list;
          // this.costcenter_type_list = dataList?.costcenter_type_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          // this.owner_list = dataList?.user_list;
          // this.accounting_list = dataList?.accounting_list;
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

    this.apiService.post('costprofitcenter/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setCostprofitcenterDataList(data.data);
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
    this.apiService.post('costprofitcenter/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setCostprofitcenterDataList(data.data);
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

    const modalRef = this.mService.open('CostcentercategoryComponent', modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  openAddCCtypeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open('CostcentertypeComponent', modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    if (type == "cost_head") {
      if (this.model.cost_type_id == '') {
        this.alertService.showAlert('Warning', `Please select the Cost Type`, 'warning');
        return;
      }
      const modalRef = this.mService.open(FindCostHeadComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.cost_type_id = this.model.cost_type_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.owner = item;
        this.model.cost_head_id = item.id;
        this.model.cost_head_name = item.name;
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
}
