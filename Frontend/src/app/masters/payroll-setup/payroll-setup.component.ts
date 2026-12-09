import { ChangeDetectorRef, Component, Input, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { Subject } from 'rxjs';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { NgForm } from '@angular/forms';
import { FindcaComponent } from '../accounts/findca/findca.component';

@Component({
  selector: 'app-payroll-setup',
  //standalone: true,
  //imports: [],
  templateUrl: './payroll-setup.component.html',
  styleUrl: './payroll-setup.component.scss'
})
export class PayrollSetupComponent {

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},

    { key: 'name', display: 'Name' },

    { key: 'is_active', display: 'Status', condition: (item) => item.is_active == 1 ? 'Active' : 'Inactive' },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;


  public userPermissions: any = {};
  public buttonConfig: any = {};

  model: any = {
    id: '',
    no_of_hours_per_day: '',
    gratutity: [{ id: '', from_year: '', to_year: '', no_of_days_salary: '' }],
    additional_account: [],
    deduction_account: []
  };

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  searchIconActive: boolean;
  addition_account: any = [];
  deduction_account: any = [];

  Days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  activeDays: string[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService
  ) { }

  ngOnInit() {
    // this.getDropdownData();
    // Configure button visibility based on user permissions
    this.configureButtons();

    this.getAll();

    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }


  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }


    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }

  }
  getAll() {
    this.apiService.get('payrollsetup')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.model = data.data;
          this.addInput('');
          this.activeDays = this.model.week_end.split(',').map(String);
          // this.model.additional_account = [
          //   { name: 'A1', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A2', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A3', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A4', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A5', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A6', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A7', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A8', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A9', account_id: '', account_no: '', account_name: '' },
          //   { name: 'A10', account_id: '', account_no: '', account_name: '' },
          // ]
          // this.model.deduction_account = [
          //   { name: 'D1', account_id: '', account_no: '', account_name: '' },
          //   { name: 'D2', account_id: '', account_no: '', account_name: '' },
          //   { name: 'D3', account_id: '', account_no: '', account_name: '' },
          //   { name: 'D4', account_id: '', account_no: '', account_name: '' },
          //   { name: 'D5', account_id: '', account_no: '', account_name: '' },
          // ]
        });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.addition_account = dataList?.addition_account;
          this.deduction_account = dataList?.deduction_account;
          this.model.additional_account = this.addition_account;
          this.model.deduction_account = this.deduction_account;
        });
  }


  addInput(item: any) {
    const allItemsHaveIds = this.model.gratutity.every(item => item.from_year != '');

    if (allItemsHaveIds) {
      this.model.gratutity.push({
        id: '',
        payroll_setup_id: '',
        from_year: '',
        to_year: '',
        no_of_days_salary: '',

      });


    }
  }
  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', 'AddcurrencyComponent');
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', 'AddcurrencyComponent');
    this.modalRef.componentInstance.itemId = item;
  }

  ngOnDestroy(): void {

  }

  checkTimeFormat() {
    if (!this.model.grace_time.match(/^([0-1][0-9]|2[0-3]):([0-5][0-9])$/)) {
      alert('Please enter a valid time in HH:MM format');
      return;
    }
  }

  saveFormsubmit(f: NgForm) {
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

  saveItem(model: any) {

    this.apiService.post('payrollsetup/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.masterService.setDataList(data.data);
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('payrollsetup/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // this.masterService.setDataList(data.data);
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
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
    if (type == "deduction_accounts" || type == "additional_accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //this.model.accounts[index].account_id = this.model.accounts[index].id;
        if (type == "deduction_accounts") {
          this.model.deduction_account[index].account_id = item.id;
          this.model.deduction_account[index].account_no = item.account_no;
          this.model.deduction_account[index].account_name = item.account_name;
        }
        else if (type == "additional_accounts") {
          this.model.additional_account[index].account_id = item.id;
          this.model.additional_account[index].account_no = item.account_no;
          this.model.additional_account[index].account_name = item.account_name;

        }

        modalRef.close();
      });
    }
  }

  toggleDay(day: string) {
    if (this.activeDays.includes(day)) {
      this.activeDays = this.activeDays.filter((d) => d !== day); // remove
    } else {
      this.activeDays.push(day); // add
    }
    this.model.week_end = this.activeDays.join(",");
  }
}
