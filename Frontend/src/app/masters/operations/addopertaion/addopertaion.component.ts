import { ChangeDetectorRef, ElementRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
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
import { FindmachineComponent } from '../../machines/findmachine/findmachine.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AlertService } from 'src/app/_services/alert.service';

@Component({
  selector: 'app-addopertaion',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addopertaion.component.html',
  styleUrl: './addopertaion.component.scss'
})
export class AddopertaionComponent {

  title: any = "Add Operation";
  model: any = {
    id: '',
    item_id: '',
    item_no: '',
    description: '',
    type: '',
    is_dailyplan: '',
    machines: [{
      id: '',
      machine_id: '',
      machine_no: '',
      machine_name: '',
      machine_type: '',
      remarks: ''
    }],
    notes: '',
    attachments: [],
    attachments_list: []
  };
  btnName: any;
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = "";
  // @Output() saveItem = new EventEmitter<any>();
  // @Output() updateItem = new EventEmitter<any>();
  branchComonent: any;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  location_list: any;
  accounting_list: any;
  order_intervals_list: any;
  type_list: any = ['Inventory', 'Non-Inventory'];
  procurement_method_list: any;
  valuation_method_list: any;
  planning_method_list: any;
  issue_method_list: any;
  gl_accounts_list: any;
  uom_groups_list: any;
  searchIconActive: boolean;
  types = "operations";
  editMode: boolean = false;

  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB

  private menuId = 72; // The ID for this menu
  public userPermissions: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,

    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
    private alertService: AlertService,
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    console.log("branchId:", this.itemId);
    if (this.itemId == "") {
      this.title = "Add " + this.title;
      this.btnName = "Save";
      this.editMode = true;
    }
    else {
      this.title = "Edit " + this.title;
      this.btnName = "Update";
      this.editMode = true;
      this.getItemData(this.itemId);
    }

    this.getDropdownData();
  }
  send() { this.ngForm.onSubmit(undefined); }
  saveBranchFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = this.model.id;

    const itemsData = this.model.machines.filter(existingItem => existingItem.machine_id && existingItem.machine_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Machine should not be left empty.`, "warning");
      return;
    }

    if (itemId == "") {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getItemData(item_id) {
    this.apiService.get('operations/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          //this.model.selected_whse = [];
          this.addInput('');
        }
      );
  }

  saveItem(model: any) {

    this.apiService.post('operations/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();

            this.masterService.setOperationDataList(data.data);
            this.modalService.close();


          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('operations/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setOperationDataList(data.data);
            this.modalService.close();

          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  getDropdownData() {
    this.apiService.get('items/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.country_list = dataList?.country_list;

          this.location_list = dataList?.location_list;
          this.accounting_list = dataList?.accounting_list;
          this.order_intervals_list = dataList?.order_intervals_list;
          this.planning_method_list = dataList?.planning_method_list,
            this.procurement_method_list = dataList?.procurement_method_list,
            this.issue_method_list = dataList?.issue_method_list;
          this.gl_accounts_list = dataList?.gl_accounts_list;
          this.valuation_method_list = dataList?.valuation_method_list;
          this.uom_groups_list = dataList?.uom_groups_list;

          // this.accounting_list.forEach(item => {
          //   item.account_id = item.id;
          //   item.account_no = '';
          //   item.account_name = '';
          //   item.id = '';
          // });
          // Check if this.model.accounts is defined and an array
          if (!Array.isArray(this.model.accounts)) {
            this.model.accounts = [];
          }

          if (this.model.accounts.length === 0) {
            this.model.accounts = this.accounting_list;
          }

          //  console.log('this.country_list:'+JSON.stringify(this.model.accounts));
        });
  }


  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.machines.every(item => item.machine_id != '');
    if (allItemsHaveIds) {
      this.model.machines.push({
        id: '',
        machine_id: '',
        machine_no: '',
        machine_name: '',
        machine_type: '',
        remarks: ''
      });


    }
  }

  onInputChange(event: any, index: number, field: string) {
    this.model.machines[index][field] = event.target.value;

  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    //alert(type)
    if (type == "accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //this.model.accounts[index].account_id = this.model.accounts[index].id;
        this.model.accounts[index].ca_account_id = item.id;
        this.model.accounts[index].account_no = item.account_no;
        this.model.accounts[index].account_name = item.account_name;
        //this.model.accounts[index].id = '';
        console.log('this.country_list:' + JSON.stringify(this.model.accounts));
        modalRef.close();
      });
    }
    else if (type == "machines") {

      this.modalService.selectMultipleItems_Machine(this);

      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FindmachineComponent, modalOptions);
      // modalRef.componentInstance.method = "multipleSelect";


      // modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any[]) => {
      //   console.log("Received selected items:", selectedFilteredItems); // Debugging log

      //   selectedFilteredItems.forEach((item) => {
      //     // Check if the machine already exists in the array
      //     const index = this.model.machines.findIndex(existingMachine => existingMachine.machine_id === item.id);

      //     if (index === -1) {
      //       // Add the machine if it does not already exist
      //       const machine_new = {
      //         machine_id: item.id,
      //         machine_no: item.machine_no,
      //         machine_name: item.name,
      //         machine_type: item.machine_type
      //       };

      //       console.log("Adding machine:", machine_new); // Debugging log for added machine
      //       this.model.machines.push(machine_new); // Add the new machine to the array
      //     } else {
      //       // If the machine already exists, show a warning message
      //       alert("Warning!");
      //     }
      //   });

      //   this.addInput(''); // Add the input after processing all selected items
      //   modalRef.close(); // Close the modal after all selected items are processed
      // });

      // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //   this.model.machines[index].machine_id = item.id;
      //   this.model.machines[index].machine_no = item.machine_no;
      //   this.model.machines[index].machine_name = item.name;
      //   this.model.machines[index].machine_type = item.machine_type;
      //   this.addInput('');
      //   modalRef.close();
      // });
    }
    else if (type == "items") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 1; //inventory item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.item_no = item.item_no;
        this.model.item_id = item.id;

        modalRef.close();
      });
    }

    else if (type == "operations") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 4; //For Operations
      modalRef.componentInstance.type = "Item_Group_Operations_only";

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.item_no = item.item_no;
        this.model.item_id = item.id;
        this.model.description = item.name;
        modalRef.close();
      });
    }

  }
  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model?.machines?.length || 0;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }
}
