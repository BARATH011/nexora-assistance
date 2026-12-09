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
import { FindBranchComponent } from '../../branch/find-branch/find-branch.component';
import { AlertService } from 'src/app/_services/alert.service';


@Component({
  selector: 'app-adduser',

  templateUrl: './adduser.component.html',
  styleUrl: './adduser.component.scss'
})
export class AdduserComponent {

  [x: string]: any;
  @ViewChild('contentToDisplay', { static: true }) contentContainer: ElementRef;



  employee_list: any = [ 
  ]

  departmentList: any = [{
    id: 1,

    name: 'HR'
  },
  {
    id: 2,
    name: 'Dev Ops'
  },
  {
    id: 3,
    name: 'Sales'
  },
  {
    id: 4,
    name: 'Admin'
  },
  {
    id: 5,
    name: 'Support'
  }
  ]

  branchList: any = [{
    id: 1,
    branch_code: 'AAA001',
    branch_name: 'Covai'
  },
  {
    id: 2,
    branch_code: 'AAA002',
    branch_name: 'Erode'
  },
  {
    id: 3,
    branch_code: 'AAA003',
    branch_name: 'Salem'
  },
  {
    id: 4,
    branch_code: 'AAA004',
    branch_name: 'Namakkal'
  },
  {
    id: 5,
    branch_code: 'AAA005',
    branch_name: 'Madurai'
  }
  ]
  nativeElement: any;
  searchIconActive: boolean;
  fileUrl = DattaConfig.fileUrl;
  types = "items";
  title: any = "Add User";
  model: any = {
    id:'',
    branch: [{ id: '', branch_id: '',  branch_code: '', branch_name: '', is_default: '' }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = { id: "", branch: [{ id: '', branch_id: '',  branch_code: '', branch_name: '', is_default: '' }] };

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
  private menuId = 11; // The ID for this menu
  public userPermissions: any = {};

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
    if (this.itemId?.id == "") {
      this.title = "Add User";
      this.btnName = "Save";
      this.getNextItem();
    }
    else {
      this.title = "Edit User";
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.itemId?.id);
      // setTimeout(() => {
      //   this.selectCountry(this.model.country_id);
      // }, 2000);
    }

    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.owner_list = dataList;
      console.log("location_list:", this.owner_list);
    });
    this.warehouseService.getCostcentertypeList().subscribe(dataList => {
      this.costcenter_type_list = dataList;
      //console.log("state_list:", this.state_list);
    });
  }

   

  getNextItem() {
    
      //this.isCodeDisable = true;
      this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
        .subscribe(
          data => {
            this.model.code = data.data;
          }
        );
    
  }

  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;


    const branchData = this.model.branch.filter(existingItem => existingItem.branch_id && existingItem.branch_id !== '');

    if (branchData.length == 0) {
      this.alertService.showAlert("Warning!", `Branch should not be left empty.`, "warning");
      return;
    }

    const hasDefaultBranch = this.model.branch.some(item => item.is_default);

    if (!hasDefaultBranch) {
      this.alertService.showAlert("Warning!", `Please select at least one Default Branch.`, "warning");
      return;
    }

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.branch.every(item => item.branch_id != '');
    if (allItemsHaveIds) {
      this.model.branch.push({
        id: '',
        branch_id: '',
        branch_code: '',
        branch_name: '',
        is_default: '',

      });


    }
  }

  getItemData(item_id) {
    this.apiService.get('users/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.addInput('');
        }
      );
  }

  getDropdownData() {
    this.apiService.get('users/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.employee_list = dataList?.employee_list;

          this.branchList = dataList?.branch_list;
          this.departmentList = dataList?.department_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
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

    this.apiService.post('users/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setUserDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('users/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setUserDataList(data.data);
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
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

  onEmployeeChange(event: any) {
    const empId = event.target.value; // Get selected employee ID

    const selectedEmployee = this.employee_list.find(emp => emp.id == empId);

    if (selectedEmployee) {
      this.model.emp_id = selectedEmployee.id;
        this.model.emp_name = selectedEmployee.name;
        this.model.email = selectedEmployee.email_id;
        this.model.mobile = selectedEmployee.mobile_no;
        this.model.mobile_device_id = selectedEmployee.mobile_device_id;
    }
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

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }


  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "branch") {
      const modalRef = this.mService.open(FindBranchComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        const itemExists = this.model.branch.some(existingItem => existingItem.branch_id === item.id);

        if (!itemExists) {

         // this.model.branch[index].branch = item;
          this.model.branch[index].branch_id = item.id;
          this.model.branch[index].branch_code = item.branch_code;
          this.model.branch[index].branch_name = item.branch_name;
          this.model.branch[index].company_name = item.company_name;
          this.model.branch[index].is_default = '';
        }
        else {
          this.alertService.showAlert("Warning!", `Branch name ${item.branch_name} already exists.`, "warning");

        }
        this.addInput('');
        modalRef.close();
      });
    }
  }

  toggleDefault(event: any, item: any) {
    this.model.branch.forEach(branch => {
      branch.is_default = false;
    });
    item.is_default = event.target.checked; // Update item.is_default with the new checkbox value
  }
  deleteBranch(item: any, index: number): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this row?')
      .then((result) => {
        if (result.isConfirmed) {

          const branch_id = item.id;

          if (branch_id === "" || branch_id === null || branch_id === undefined) {
            // Remove the item from the array using splice
            this.model.branch.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.suppliers = [...this.model.suppliers];
          } else {
            this.apiService.delete('users/deleteUserBranch/' + branch_id)
              .subscribe(
                data => {
                  // Optionally handle successful deletion here
                  console.log('Item successfully deleted:', data);
                  // Remove the item from the array
                  this.model.branch.splice(index, 1);
                  // Ensure change detection picks up the change
                  this.model.branch = [...this.model.branch];
                },
                error => {
                  // Handle error scenario
                  console.error('Error deleting branch:', error);
                }
              );
          }
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });
  }


}
