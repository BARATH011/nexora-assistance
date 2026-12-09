import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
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
import { LocationComponent } from '../../location/location.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindpartnerComponent } from '../../businesspartner/findpartner/findpartner.component';
import { FindwhseComponent } from '../../warehouses/findwhse/findwhse.component';
import { FindTechspecComponent } from '../../technical-specification/find-techspec/find-techspec.component';
import { AlertService } from 'src/app/_services/alert.service';
import { FindChecklistComponent } from 'src/app/maintenance/pm-checklist/find-checklist/find-checklist.component';
import { FindempComponent } from '../../employees/findemp/findemp.component';
import { FindbppComponent } from '../../bpproject/findbpp/findbpp.component';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-addmachine',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addmachine.component.html',
  styleUrl: './addmachine.component.scss'
})
export class AddmachineComponent {


  title: any = "Machine/Equipment Master";
  model: any = {
    id: '',
    location_id:1,
    department_id:1,
    machine_category_id:1,
    item_id: '',
    item_no: '',
    item_group_id: 2,
    description: '',
    type: 'Machine',
    is_dailyplan: '',
    status: '1',
    technical_spec: [{ id: '', spec_id: '', spec_no: '', spec_name: '' }],
    spare_items: [{
      id: '',
      item_id: '',
      item_no: '',
      item_name: '',
      spare_life: '',
      std_strokes_qty: '',
      life_comp: '',
    }],
    notes: '',
    attachments: []
  };
  btnName: any;
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: '' };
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
  item_groups_list: any;
  users_list: any;
  emp_list: any = [];
  searchIconActive: boolean;
  types = "machines";
  editMode: any = false;
  type_list: any = [
    { id: 'Machine', name: 'Machine' },
    { id: 'Equipment', name: 'Equipment' },
    { id: 'Instrument', name: 'Instrument' },
    { id: 'Tools', name: 'Tools' },


  ]
    ;
  amc_warrenty_type_list: any = ['AMC', 'Warrenty'];
  //status_list: any = ['Active', 'Sold', 'In-active']
  status_list: any = [{ id: 1, name: 'Active' }, { id: 2, name: 'In-Active' }, { id: 3, name: 'Under Maintenance' }]
  group_list: any = []
  machine_category_list: any = [];
  department_list: any = [];
  private menuId = 74; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
  fixed_asset_id: any;
  userbranch_list: any = [];
  default_branch_id: string;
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
    private userAccessService: UserAccessService,
    private alertService: AlertService,
    private tabService: TabService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
    this.getDropdownData();
    console.log("branchId:", this.itemId);
    if (this.itemId?.id == "") {
     // this.title = "Add " + this.title;
      this.btnName = "Save";
      this.editMode = true;
      this.model.branch_id = this.default_branch_id;
    }
    else {
     // this.title = "Edit " + this.title;
      this.btnName = "Update";
      this.editMode = true;
      this.getItemData(this.itemId?.id);
    }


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
    this.apiService.get('machine/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          //this.model.selected_whse = [];
          this.addInput('');
          this.addSpareInput('');
        }
      );
  }

  saveItem(model: any) {

    this.apiService.post('machine/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.getAll();

            this.masterService.setMachineDataList(data.data);
            this.modalService.close();


          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('machine/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setMachineDataList(data.data);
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
          // this.fixed_asset_id = dataList?.fixed_asset_id;
          this.emp_list = dataList?.emp_list;
          this.machine_category_list = dataList?.machine_category_list;
          this.users_list = dataList?.users_list;
          this.country_list = dataList?.country_list;
          this.department_list = dataList?.department_list;
          this.item_groups_list = dataList?.item_groups_list;
          this.location_list = dataList?.location_list;
          this.accounting_list = dataList?.accounting_list;
          this.order_intervals_list = dataList?.order_intervals_list;
          this.planning_method_list = dataList?.planning_method_list,
            this.procurement_method_list = dataList?.procurement_method_list,
            this.issue_method_list = dataList?.issue_method_list;
          this.gl_accounts_list = dataList?.gl_accounts_list;
          this.valuation_method_list = dataList?.valuation_method_list;
          this.uom_groups_list = dataList?.uom_groups_list;
          this.userbranch_list = dataList?.userbranch_list;

          //  this.model.item_group_id = this.fixed_asset_id;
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

  deleteTechItem(item: any, index: number): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {

          const item_id = item.id;

          if (item_id === "" || item_id === null || item_id === undefined) {
            // Remove the item from the array using splice
            this.model.technical_spec.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.technical_spec = [...this.model.technical_spec];
          } else if (item_id != "" && item_id != undefined) {
            this.apiService.get('machine/deleteTechItem/' + item_id)
              .subscribe(
                data => {
                  const response = data.data;
                  if (data.status == 'success') {
                    this.model.technical_spec.splice(index, 1);
                    this.model.technical_spec = [...this.model.technical_spec];
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');

                  }
                  else {
                    this.alertService.showAlert('Warning!', data.message, 'error');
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

  deleteSpareItem(item: any, index: number): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {

          const item_id = item.id;

          if (item_id === "" || item_id === null || item_id === undefined) {
            // Remove the item from the array using splice
            this.model.spare_items.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.spare_items = [...this.model.spare_items];
          } else if (item_id != "" && item_id != undefined) {
            this.apiService.get('machine/deleteSpareItem/' + item_id)
              .subscribe(
                data => {
                  const response = data.data;
                  if (data.status == 'success') {
                    this.model.spare_items.splice(index, 1);
                    this.model.spare_items = [...this.model.spare_items];
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');

                  }
                  else {
                    this.alertService.showAlert('Warning!', data.message, 'error');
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

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.technical_spec.every(item => item.spec_id != '');
    if (allItemsHaveIds) {
      this.model.technical_spec.push({
        id: '',
        spec_id: '',
        spec_no: '',
        spec_name: '',

      });


    }
  }
  addSpareInput(item: any) {
    const allItemsHaveIds = this.model.spare_items.every(item => item.spec_id != '');
    if (allItemsHaveIds) {
      this.model.spare_items.push({
        id: '',
        item_id: '',
        item_no: '',
        item_name: '',
        spare_life: '',
        std_strokes_qty: '',
        life_comp: '',

      });


    }
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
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
    // else if (type == "tech_spec") {
    //   modalOptions = {
    //     // backdrop: 'static',
    //     keyboard: false,
    //     size: 'lg'
    //   };
    //   modalRef = this.mService.open(FindTechspecComponent, modalOptions);
    //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    //     // Check if warehouse with the same id already exists in selected_whse
    //     const techSpecExists = this.model.technical_spec.some(spec => spec.spec_id === item.id);

    //     if (techSpecExists) {
    //       this.alertService.showAlert("Warning!", "Selected item already exists.", "warning");
    //       return;
    //     }

    //     // Ensure the index is valid
    //     if (this.model.technical_spec[index]) {
    //       this.model.technical_spec[index].spec_name = item.description;
    //       this.model.technical_spec[index].spec_id = item.id;
    //       this.model.technical_spec[index].spec_no = item.code;

    //       // Add additional input if necessary
    //       this.addInput('');
    //     } else {
    //       console.error("Invalid index:", index);
    //     }

    //     modalRef.close();

    //   });
    // }
    else if (type == "tech_spec") {

      this.modalService.selectMultipleTechspecItems(this);
    }

    else if (type == "bp_project") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.project = item;
        this.model.project_id = item.id;

        modalRef.close();
      });
    }
    else if (type == "items") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };

      if (this.model.item_group_id == '') {
        this.alertService.showAlert("Warning!", `Please select Item group.`, "warning");
        return;
      }

      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_group_id = this.model.item_group_id; //sales item  
      modalRef.componentInstance.type = "Item_Group_Exclude_Machine";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.item_no = item.item_no;
        this.model.item_id = item.id;
        this.model.description = item.name;
        modalRef.close();
      });
    }
    // else if (type == "spare_items") {
    //   modalOptions = {
    //     // backdrop: 'static',
    //     keyboard: false,
    //     size: 'lg'
    //   };
    //   modalRef = this.mService.open(FinditemComponent, modalOptions);
    //   modalRef.componentInstance.item_group_id = this.model.item_group_id; //sales item  
    //   modalRef.componentInstance.type = "Item_Group_Exclude";

    //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    //     const spareExists = this.model.spare_items.some(spec => spec.item_id === item.id);

    //     if (spareExists) {
    //       this.alertService.showAlert("Warning!", "Selected item already exists.", "warning");
    //       return;
    //     }

    //     // Ensure the index is valid
    //     if (this.model.spare_items[index]) {
    //       this.model.spare_items[index].item_no = item.item_no;
    //       this.model.spare_items[index].item_id = item.id;
    //       this.model.spare_items[index].item_name = item.name;
    //       // Add additional input if necessary
    //       this.addSpareInput('');
    //     } else {
    //       console.error("Invalid index:", index);
    //     }
    //     modalRef.close();

    //   });
    // }

    else if (type == "spare_items") {

      this.modalService.selectMultipleSpareItems(this);
    }


    else if (type == "pmchecklist") {

      modalRef = this.mService.open(FindChecklistComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("item:", item);
        this.model.checklist = item;
        this.model.pm_check_list_no = item.id;

      });
    }
    else if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Supplier";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.amc_vendor = item;
        this.model.amc_warrenty_vendor_id = item.id;
        this.model.name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        //this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "incharge") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        this.model.incharge = item;
        this.model.incharge_id = item.id;
        this.model.incharge_name = item.name;

        modalRef.close();
      });
    }
    else if (type == "warehouse") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);

        this.model.warehouse = item;
        this.model.warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
        this.model.warehouse_id = item.id;
      });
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

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model?.technical_spec?.length || 0;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  get emptySpareRows() {
    const minRows = 7;
    const itemsLength = this.model?.spare_items?.length || 0;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

}
