import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  Output,
  ViewChild,
  SimpleChanges,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';

import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import {
  NgbActiveModal,
  NgbModal,
  NgbModalOptions,
} from '@ng-bootstrap/ng-bootstrap';
import { FindwhseComponent } from '../../warehouses/findwhse/findwhse.component';
import { EmployeesComponent } from '../employees.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { PositionsComponent } from '../../positions/positions.component';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { DepartmentsComponent } from '../../departments/departments.component';
import { ListdepartComponent } from '../../departments/listdepart/listdepart.component';
import { ListbranchComponent } from '../../branch/listbranch/listbranch.component';
import { TermreasonsComponent } from '../../termreasons/termreasons.component';
import { EmpstatusComponent } from '../../empstatus/empstatus.component';
import { UsersComponent } from '../../users/users.component';
import { FindpartnerComponent } from '../../businesspartner/findpartner/findpartner.component';
import { FindcostcenterComponent } from '../../costcenter/findcostcenter/findcostcenter.component';
import { FindempComponent } from '../findemp/findemp.component';
import { AdduserComponent } from '../../users/adduser/adduser.component';
import { SalesempComponent } from '../../salesemp/salesemp.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindPayelmComponent } from '../../pay-element/find-payelm/find-payelm.component';
import { FindLeaveComponent } from '../../leaves/find-leave/find-leave.component';
import { TabService } from 'src/app/_services/tab.service';
import { AddbranchComponent } from 'src/app/masters/branch/addbranch/addbranch.component';
import { AddBranchComponent } from '../../branch-details/add-branch/add-branch.component';

@Component({
  selector: 'app-addemp',

  templateUrl: './addemp.component.html',
  styleUrl: './addemp.component.scss',
})
export class AddempComponent {
  @ViewChild('f') ngForm: NgForm;
  @ViewChild('searchInput') searchInput!: ElementRef;
  searchIconActive = false;
  selected_whse: any = [{ id: '', warehouse_name: '', warehouse_code: '' }];
  private pendingWarehouseIds: string[] = [];
  @Input() modelType: any = 'Card';
  warehouse_list: any;
  position_list: any;
  state_list: any;
  wa_state_list: any;
  ha_state_list: any;
  department_list: any;
  users_list: any;
  emp_costtype_list: any = [
    { id: 'Hour', name: 'Hour' },
    { id: 'Day', name: 'Day' },
    { id: 'Week', name: 'Week' },
    { id: 'Month', name: 'Month' },
    { id: 'Year', name: 'Year' },
  ];

  salary_type_list: any = [
    { id: 'Hour', name: 'Hour' },
    { id: 'Day', name: 'Day' },
    { id: 'Week', name: 'Week' },
    { id: 'Month', name: 'Month' },
    { id: 'Year', name: 'Year' },
    { id: 'Semimonthly', name: 'Semimonthly' },
    { id: 'Biweekly', name: 'Biweekly' },
  ];

  gender_list: any = [
    { id: 'Male', name: 'Male' },
    { id: 'Female', name: 'Female' },
    { id: 'Not Specified', name: 'Not Specified' },
  ];

  marital_status_list: any = [
    { id: 'Single', name: 'Single' },
    { id: 'Married', name: 'Married' },
    { id: 'Divorced', name: 'Divorced' },
    { id: 'Widowed', name: 'Widowed' },
    { id: 'Not Specified', name: 'Not Specified' },
  ];
  paid_category_list: any = ['Monthly'];
  chartaccount_list: any = [];
  empstatus_list: any;
  termination_reason_list: any;
  bank_list: any = [];
  sales_emp_list: any;
  id: any;
  item_list: any = [];
  viewFiles(filepath: any) {
    let url = DattaConfig.fileUrl + '/' + filepath;
    alert(url);
  }
  fileUrl = DattaConfig.fileUrl;
  types = 'employees';

  model: any = {
    id: '',
    warehouse_id: '',
    restrict_warehouse: false,
    linked_vendor: { id: '', name: '' },
    cost_center: { id: '', name: '' },
    manager: { id: '', name: '' },
    pay_elements: [
      {
        id: '',
        pay_element_id: '',
        code: '',
        name: '',
        paid_category: '',
        amount: '',
        effective_date: '',
        ot: '',
        gl_account_id: '',
        remarks: '',
      },
    ],
    leave_details: [{ id: '', code: '', name: '', total_leaves: '' }],
    dependants: [
      {
        relationship_type: '',
        full_name: '',
        passport_no: '',
        passport_exp_date: '',
        passport_issue_date: '',
        visa_no: '',
        visa_date: '',
        visa_expire_date: '',
      },
    ],
    trainings: [this.createEmptyTraining()],
    other_cards: [this.createEmptyOtherCard()],
    increment_details: [this.createEmptyIncrementDetail()],
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  @ViewChild('fileInput') fileInput!: ElementRef;
  shippingtype_list: any;
  propertyList: any[] = [
    { id: 1, name: 'Item property 1' },
    { id: 2, name: 'Item property 2' },
    { id: 3, name: 'Item property 3' },
    { id: 4, name: 'Item property 4' },
    { id: 5, name: 'Item property 5' },
  ];
  currency_list: any;
  group_list: any;
  bp_type_list: any;
  payment_term_list: any;
  price_list: any;
  dunning_term_list: any;
  cc_type_list: any;
  effective_discount_group_list: any;
  effective_price_list: any;
  priority_list: any;
  industry_list: any;
  country_list: any;
  payment_block_list: any;
  allocation_code_list: any;
  vendor_list: any;
  item_groups_list: any;
  uom_groups_list: any;
  manufacturers_list: any;
  manage_itemby_list: any;
  customs_groups_list: any;
  tax_groups_list: any;
  valuation_method_list: any = [];
  gl_accounts_list: any;
  planning_method_list: any = [];
  procurement_method_list: any = [];
  company_branch_list: any[] = [];
  branch_list: any[] = [];
  issue_method_list: any;
  order_intervals_list: any;
  emp_type_list: any;
  errors: Array<string> = [];

  btnName: string;
  fileExt: string = 'JPG, GIF, PNG, PDF';
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;

  iconButtonConfig = [
    // {
    //   name: 'Print',
    //   onclickevent: () => this.printRecord()
    // },
    // {
    //   name: 'Excel',
    //   onclickevent: () => this.excelRecord()
    // },
    // // {
    // //   name: 'Word',
    // //   onclickevent: () => void()
    // // },
    // {
    //   name: 'PDF',
    //   onclickevent: () => this.viewReport()
    // },

    // {
    //   name: 'Find',
    //   onclickevent: () => this.findRecord()
    // },
    // {
    //   name: 'Add New',
    //   onclickevent: () => this.addNewRecord()
    // },
    // {
    //   name: 'First Record',
    //   onclickevent: () => this.firstRecord()
    // },
    // {
    //   name: 'Previous Record',
    //   onclickevent: () => this.previousRecord()
    // },
    // {
    //   name: 'Next Record',
    //   onclickevent: () => this.nextRecord()
    // },

    // {
    //   name: 'Last Record',
    //   onclickevent: () => this.lastRecord()
    // },
    // {
    //   name: 'Duplicate',
    //   onclickevent: () => this.duplicateRecord()
    // },
    {
      name: 'Back',
      onclickevent: () => this.back(),
    },
  ];

  public userPermissions: any = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: EmployeesComponent,
    private toastr: ToastrService,
    private mService: NgbModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private masterService: MasterdataService,
    private warehouseService: WarehouseService,
    public activeModal: NgbActiveModal,
    private userAccessService: UserAccessService,
    private tabService: TabService,
  ) {}

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(
      this.menuId,
    );
    // this.title = this.userPermissions.title;
    //this.getMeuData(this.menuId);
    // if (!this.itemId) {
    //   this.route.params.subscribe(params => {
    //     this.itemId = params['id'] || '';

    //   });
    // }
    // this.setupMode(this.itemId);
    this.tabService.changeFormMenuType(this);

    this.getDropdownData(); // existing employee dropdowns
    this.loadBranchMasterList(); // separate branch master list
    this.loadWarehouseService();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
      if (this.itemId != 0) this.setupEditMode(this.itemId);
    }
  }

  setupAddMode() {
    // this.title = "Add " + this.title;
    this.btnName = 'Save';
    this.editMode = false;
  }

  setupEditMode(itemId) {
    // this.title = "Edit " + this.title;
    this.btnName = 'Update';
    //this.isCodeDisable = true;
    this.editMode = true;
    this.getItemData(itemId);

    setTimeout(() => {
      this.selectCountry(this.model.wa_country_id, 'wa_state_id');
      this.selectCountry(this.model.ha_country_id, 'ha_state_id');
    }, 2000);
  }

  loadBranchMasterList() {
    this.apiService.get('branch-details').subscribe(
      (res: any) => {
        const rawList = res?.data?.data || res?.data || res?.recordset || [];

        this.branch_list = Array.isArray(rawList)
          ? rawList.map((item: any) => ({
              ...item,
              id: item.id,
              code: item.branch_code || item.code || '',
              name: item.branch_name || item.name || '',
            }))
          : [];

        console.log('Branch Dropdown List:', this.branch_list);
        this.cdr.detectChanges();
      },
      (error) => {
        console.error('Error loading branch master list:', error);
        this.branch_list = [];
      },
    );
  }

  loadWarehouseService() {
    this.warehouseService.getPositionList().subscribe((dataList) => {
      this.position_list = dataList;
    });
    this.warehouseService.getDepartmentList().subscribe((dataList) => {
      this.department_list = dataList;
    });
    this.warehouseService.getEmpstatusList().subscribe((dataList) => {
      this.empstatus_list = dataList;
    });
    this.warehouseService.getTermreasonList().subscribe((dataList) => {
      this.termination_reason_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe((dataList) => {
      this.sales_emp_list = dataList;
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
  send() {
    this.ngForm.onSubmit(undefined);
  }
  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log('dataModel:', dataModel);
    let itemId = this.model.id;
    if (itemId == '') {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.zone.run(() => {
      this.apiService.post('employees/add', model).subscribe((data) => {
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setDataList(data.data);
          this.cdr.detectChanges();
          //  console.log('this.dataList:'+JSON.stringify(this.dataList));
          this.modalService.close();
          this.back();
        } else {
          this.toastr.success(data.message, 'Error');
        }
      });
    });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService
      .post('employees/update/' + itemId, model)
      .subscribe((data) => {
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setDataList(data.data);
          //this.getAll();
          this.cdr.detectChanges();
          // console.log('this.branchList:'+JSON.stringify(this.branchList));
          this.back();
          this.modalService.close();
        } else {
          this.toastr.success(data.message, 'Error');
        }
      });
  }

  getItemData(item_id: any) {
    this.apiService.get('employees/' + item_id).subscribe((data) => {
      this.model = data.data;
      //this.model.selected_whse = [];
      this.model?.pay_elements.push({
        id: '',
        code: '',
        name: '',
        paid_category: '',
        remarks: '',
      });
      this.model?.leave_details.push({
        id: '',
        code: '',
        name: '',
        total_leaves: '',
        remarks: '',
      });
      if (!this.model.dependants || this.model.dependants.length === 0) {
        this.model.dependants = [
          {
            relationship_type: '',
            full_name: '',
            passport_no: '',
            passport_exp_date: '',
            passport_issue_date: '',
            visa_no: '',
            visa_date: '',
            visa_expire_date: '',
          },
        ];
      } else {
        this.model.dependants.push({
          relationship_type: '',
          full_name: '',
          passport_no: '',
          passport_exp_date: '',
          passport_issue_date: '',
          visa_no: '',
          visa_date: '',
          visa_expire_date: '',
        });
      }

      if (!this.model.trainings || this.model.trainings.length === 0) {
        this.model.trainings = [this.createEmptyTraining()];
      } else {
        this.model.trainings.push(this.createEmptyTraining());
      }

      if (!this.model.other_cards || this.model.other_cards.length === 0) {
        this.model.other_cards = [this.createEmptyOtherCard()];
      } else {
        this.model.other_cards.push(this.createEmptyOtherCard());
      }

      if (this.model.warehouse_id) {
        this.pendingWarehouseIds = String(this.model.warehouse_id).split(',').filter(Boolean);
        this.resolveSelectedWarehouses();
      } else {
        this.selected_whse = [{ id: '', warehouse_name: '', warehouse_code: '' }];
      }

      if (
        !this.model.increment_details ||
        this.model.increment_details.length === 0
      ) {
        this.model.increment_details = [this.createEmptyIncrementDetail()];
      } else {
        this.model.increment_details.push(this.createEmptyIncrementDetail());
      }
    });
  }

  selectCountry(country_id: any, state_id: any) {
    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        if (state_id == 'wa_state_id')
          this.wa_state_list = this.country_list[i]?.state_list;
        else if (state_id == 'ha_state_id')
          this.ha_state_list = this.country_list[i]?.state_list;
      }
    }
  }
  getDropdownData() {
    this.apiService.get('employees/getDropdownData').subscribe((data) => {
      const dataList = data?.data || {};

      this.bank_list = dataList?.bank_list || [];
      this.country_list = dataList?.country_list || [];
      this.position_list = dataList?.position_list || [];
      this.department_list = dataList?.department_list || [];

      // Separate dropdown sources
      // Company Branch comes from employees/getDropdownData
      this.company_branch_list =
        dataList?.company_branch_list || dataList?.branch_list || [];

      // IMPORTANT:
      // Do not assign this.branch_list here.
      // Branch list comes separately from loadBranchMasterList()

      this.users_list = dataList?.users_list || [];
      this.empstatus_list = dataList?.empstatus_list || [];
      this.termination_reason_list = dataList?.termination_reason_list || [];
      this.sales_emp_list = dataList?.sales_emp_list || [];
      this.cc_type_list = dataList?.cc_type_list || [];
      this.effective_discount_group_list =
        dataList?.effective_discount_group_list || [];
      this.effective_price_list = dataList?.effective_price_list || [];
      this.priority_list = dataList?.priority_list || [];
      this.industry_list = dataList?.industry_list || [];
      this.payment_block_list = dataList?.payment_block_list || [];
      this.allocation_code_list = dataList?.allocation_code_list || [];
      this.vendor_list = dataList?.vendor_list || [];
      this.item_groups_list = dataList?.item_groups_list || [];
      this.uom_groups_list = dataList?.uom_groups_list || [];
      this.manufacturers_list = dataList?.manufacturers_list || [];
      this.manage_itemby_list = dataList?.manage_itemby_list || [];
      this.customs_groups_list = dataList?.customs_groups_list || [];
      this.tax_groups_list = dataList?.tax_groups_list || [];
      this.order_intervals_list = dataList?.order_intervals_list || [];
      this.planning_method_list = dataList?.planning_method_list || [];
      this.procurement_method_list = dataList?.procurement_method_list || [];
      this.issue_method_list = dataList?.issue_method_list || [];
      this.gl_accounts_list = dataList?.gl_accounts_list || [];
      this.valuation_method_list = dataList?.valuation_method_list || [];
      this.emp_type_list = dataList?.emp_type_list || [];
      this.warehouse_list = dataList?.warehouse_list || [];
      this.resolveSelectedWarehouses();
    });
  }

  onFileChange(event: any) {
    let files = event.target.files;
    var reader = new FileReader();

    reader.onload = (event: any) => {
      //this.fileToUpload =  event.target.result;
    };
    // Check if there are files and if they are valid
    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    } else {
      reader.readAsDataURL(event.target.files[0]);
      console.log(event.target.files);
      this.uploadAttachments(this.model.id, event.target.files);
    }
  }

  uploadAttachments(item_id: any, files: any[]) {
    this.loading = true;
    this.errors = []; // Clear error

    // Check if there are files and if they are valid
    if (files.length === 0 || !this.isValidFiles(files)) {
      this.loading = false;
      return;
    }

    const formData = new FormData(); // Initialize FormData object

    // Append each file to the FormData object
    for (let j = 0; j < files.length; j++) {
      formData.append('files', files[j], files[j].name);
    }

    // Display formData for debugging purposes
    console.log('FormData:', formData);

    this.apiService
      .post('uploadAttachment/employee/' + item_id, formData)
      .subscribe((data) => {
        if (data.status == 'success') {
          this.loading = false;
          this.toastr.success(data.message, 'Success');

          // Clear file input field
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }

          this.model.attachments_list = data.attachments_list;
        } else {
          this.toastr.error(data.message, 'Error');
        }
      });
  }

  private isValidFiles(files) {
    // Check Number of files
    if (files.length > this.maxFiles) {
      this.errors.push(
        'Error: At a time you can upload only ' + this.maxFiles + ' files',
      );
      return false;
    }
    this.isValidFileExtension(files);
    return this.errors.length === 0;
  }
  private isValidFileExtension(files) {
    // Make array of file extensions
    var extensions = this.fileExt.split(',').map(function (x) {
      return x.toLocaleUpperCase().trim();
    });
    for (var i = 0; i < files.length; i++) {
      // Get file extension
      var ext = files[i].name.toUpperCase().split('.').pop() || files[i].name;
      // Check the extension exists
      var exists = extensions.includes(ext);
      if (!exists) {
        this.errors.push('Error (Extension): ' + files[i].name);
      }
      // Check file size
      this.isValidFileSize(files[i]);
    }
  }

  private isValidFileSize(file) {
    var fileSizeinMB = file.size / (1024 * 1000);
    var size = Math.round(fileSizeinMB * 100) / 100; // convert upto 2 decimal place
    if (size > this.maxSize)
      this.errors.push(
        'Error (File Size): ' +
          file.name +
          ': exceed file size limit of ' +
          this.maxSize +
          'MB ( ' +
          size +
          'MB )',
      );
  }

  deleteFile(file_id: any, item_id: any) {
    this.apiService
      .post('items/deleteAttachment', {
        file_id: file_id,
        item_id: item_id,
        attach_type: 'items',
      })
      .subscribe((data) => {
        if (data.status == 'success') {
          this.loading = false;
          this.toastr.success(data.message, 'Success');
          if (this.fileInput) {
            this.fileInput.nativeElement.value = '';
          }
          // this.getAll();
          this.model.attachments_list = data.attachments_list;
        } else {
          this.toastr.success(data.message, 'Error');
        }
      });
  }
  openAddManagerModal(): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
    };

    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((warehouse: any) => {
      // Check if warehouse with the same id already exists in selected_whse
      //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      this.model.manager = warehouse;
      this.model.manager_id = warehouse.id;
    });
  }
  openAddCCModal(): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
    };

    const modalRef = this.mService.open(FindcostcenterComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((warehouse: any) => {
      // Check if warehouse with the same id already exists in selected_whse
      //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      this.model.cost_center = warehouse;
      this.model.cost_center_id = warehouse.id;
    });
  }
  openAddBPModal(): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
    };

    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Vendor';
    modalRef.componentInstance.selectedWarehouse.subscribe((warehouse: any) => {
      // Check if warehouse with the same id already exists in selected_whse
      //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      this.model.linked_vendor = warehouse;
      this.model.linked_vendor_id = warehouse.id;
      // let index =0;
      // if (index !== -1) {
      //   // If warehouse with the same id exists, update it
      //   const exists = this.model.linked_vendor.some((item: { id: any; name: any; code: any; }) =>
      //     item.id == warehouse.id
      //   );
      //   if (!exists) {
      //     // If warehouse with the same properties does not exist, push it into the array
      //     this.model.linked_vendor[index].warehouse = warehouse;
      //     console.log('insert selected_whse : ', this.model.linked_vendor)
      //   }
      //   else{
      //     alert('already selected this warehouse');
      //   }

      //  this.model.selected_whse = this.selected_whse;
      // } else {
      //   // If warehouse with the same id does not exist, add it to the array
      //   // this.selected_whse.push(warehouse);
      //     const exists = this.model.linked_vendor.some((item: { id: any; name: any; code: any; }) =>
      //       item.id == warehouse.id
      //     );

      //     if (!exists) {
      //       // If warehouse with the same properties does not exist, push it into the array
      //       this.model.linked_vendor.push(warehouse);
      //       console.log('insert selected_whse : ', this.model.linked_vendor)
      //     }
      //     else{
      //       alert('already selected this linked_vendor');
      //     }
      // }
      // const exists1 = this.model.linked_vendor.some((item:any) =>
      //   item.warehouse.id === "" &&
      //   item.warehouse.name === "" &&
      //   item.warehouse.code ===""
      // );

      // if (!exists1) {
      //   // If warehouse with the same properties does not exist, push it into the array
      //   this.model.linked_vendor_id = warehouse.id ;
      //   //this.model.linked_vendor.push({id:'',item_id:'', warehouse_id: '', is_locked: '', warehouse: { id: '', warehouse_code: '', warehouse_name: '' }});
      // }
      //   console.log("Selected warehouse:", warehouse);
      //   // Optionally, close the modal or perform any other actions
      modalRef.close();
    });
  }

  // selectedWarehouse(warehouse: any){
  //   console.log(warehouse);
  //   this.selected_whse.push(warehouse);
  //   console.log("this.selected_whse:",this.selected_whse);
  //  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }

  getSelectedWarehouseNames(): string {
    const valid = this.selected_whse.filter((w: any) => w.id !== '');
    if (!valid.length) return '';
      return valid.map((w: any) => w.warehouse_name || w.name).join(', ');
    }

  removeSelectedWarehouse(item: any) {
    this.selected_whse = this.selected_whse.filter((w: any) => w.id !== item.id);
    this.model.warehouse_id = this.selected_whse.map((w: any) => w.id).join(',');
  }

  resolveSelectedWarehouses() {
    if (this.pendingWarehouseIds.length && this.warehouse_list?.length) {
      this.selected_whse = this.warehouse_list.filter((w: any) =>
        this.pendingWarehouseIds.includes(String(w.id))
      );
    }
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
    };

    let modalRef: any;

    if (type == 'department') {
      modalRef = this.mService.open(ListdepartComponent, modalOptions);
    } else if (type == 'position') {
      modalRef = this.mService.open(PositionsComponent, modalOptions);
    } else if (type == 'company_branch') {
      // Company Branch Master popup
      modalRef = this.mService.open(ListbranchComponent, modalOptions);
    } else if (type == 'branch') {  
      modalOptions = {
        keyboard: false,
        size: 'lg',
      };
      modalRef = this.mService.open(AddBranchComponent, modalOptions);
      if (modalRef?.componentInstance) {
        modalRef.componentInstance.title = 'Add Branch';
        modalRef.componentInstance.openWin = 'employee';
        modalRef.componentInstance.itemId = {
          id: '',
          branch_code: '',
          branch_name: '',
          company_id: '',
          is_active: 1,
        };
      }
    } else if (type == 'warehouse') {
      modalOptions = {
        keyboard: false,
        size: 'lg',
      };
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      if (modalRef?.componentInstance) {
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.multiSelect = true; 
        modalRef.componentInstance.selectedItems = [...this.selected_whse];
        modalRef.componentInstance.selectedWarehouse.subscribe((warehouses: any) => {
        const list = Array.isArray(warehouses) ? warehouses : [warehouses];

        list.forEach((w: any) => {
          const exists = this.selected_whse.some((item: any) => item.id === w.id);
          if (!exists) {
            this.selected_whse.push(w);
          }
        });
          this.selected_whse = this.selected_whse.filter((w: any) => w.id !== '');

          this.model.warehouse_id = this.selected_whse.map((w: any) => w.id).join(',');
          modalRef.close();
        });
      }
    } else if (type == 'users') {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg',
      };
      modalRef = this.mService.open(AdduserComponent, modalOptions);
    } else if (type == 'sales_emp') {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl',
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    } else if (type == 'termination_reason') {
      modalRef = this.mService.open(TermreasonsComponent, modalOptions);
    } else if (type == 'emp_status') {
      modalRef = this.mService.open(EmpstatusComponent, modalOptions);
    } else if (type == 'pay_elements') {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg',
      };

      modalRef = this.mService.open(FindPayelmComponent, modalOptions);

      if (modalRef?.componentInstance) {
        modalRef.componentInstance.modalRef = modalRef;

        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          this.model.pay_elements[index].pay_element_id = item.id;
          this.model.pay_elements[index].code = item.code;
          this.model.pay_elements[index].name = item.name;
          this.model.pay_elements[index].gl_account_id = item.gl_account_id;
          this.model.pay_elements[index].paid_category = item.paid_category_id;
          this.addPayEMInput('');

          modalRef.close();
        });
      }
    } else if (type == 'leaves') {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg',
      };

      modalRef = this.mService.open(FindLeaveComponent, modalOptions);

      if (modalRef?.componentInstance) {
        modalRef.componentInstance.modalRef = modalRef;

        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          this.model.leave_details[index].leave_id = item.id;
          this.model.leave_details[index].code = item.code;
          this.model.leave_details[index].name = item.name;
          this.model.leave_details[index].total_leaves = item.total_leaves;
          this.addLeaveInput('');

          modalRef.close();
        });
      }
    } else if (type == 'increment_pay_elements') {
      modalOptions = {
        keyboard: false,
        size: 'lg',
      };

      modalRef = this.mService.open(FindPayelmComponent, modalOptions);

      if (modalRef?.componentInstance) {
        modalRef.componentInstance.modalRef = modalRef;

        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          const currentRow = this.model.increment_details[index];

          const wasRowEmpty =
            (!currentRow.pay_element_id || currentRow.pay_element_id === '') &&
            (!currentRow.effective_date || currentRow.effective_date === '') &&
            (!currentRow.increment_amount ||
              currentRow.increment_amount === '') &&
            (!currentRow.remarks || currentRow.remarks === '');

          currentRow.pay_element_id = item.id;
          currentRow.pay_element_code = item.code;
          currentRow.pay_element_name = item.name;

          const isLastRow = index === this.model.increment_details.length - 1;

          if (isLastRow && wasRowEmpty) {
            setTimeout(() => {
              this.addIncrementDetail();
            }, 100);
          }

          modalRef.close();
        });
      }
    }

    if (modalRef?.componentInstance) {
      modalRef.componentInstance.modalRef = modalRef;
    } else {
      console.warn('No modal found for type:', type);
    }
  }

  back() {
    //this.router.navigateByUrl('masters/employees');
    this.tabService.back('masters/employees', this.tabId);
  }

  addPayEMInput(item: any) {
    const allItemsHaveIds = this.model.pay_elements.every(
      (item) => item.pay_element_id != '',
    );
    if (allItemsHaveIds) {
      this.model.pay_elements.push({
        id: '',
        pay_element_id: '',
        code: '',
        name: '',
        paid_category: '',
        amount: '',
        effective_date: '',
        ot: '',
        gl_account_id: '',
        remarks: '',
      });

      // Update the grand total
    }
  }

  addLeaveInput(item: any) {
    const allItemsHaveIds = this.model.leave_details.every(
      (item) => item.leave_id != '',
    );
    if (allItemsHaveIds) {
      this.model.leave_details.push({
        id: '',
        leave_id: '',
        code: '',
        name: '',
        cog_distr_rule: '',
        discount: '',
        distr_rule: '',
        tax_code: '',
        total: '',
        uom_code: '',
        remarks: '',
      });

      // Update the grand total
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.items[index][field] = val;
  }

  getItemName(item_id: any): string {
    if (item_id != '' && this.item_list) {
      const uom = this.item_list.find((item) => item.id == item_id);
      return uom ? uom.name : '';
    } else return '';
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault(); // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index);
    }
  }

  onRelationshipTypeChange(index: number, selectedValue: string) {
    if (selectedValue && selectedValue !== '') {
      const isLastRow = index === this.model.dependants.length - 1;

      if (isLastRow) {
        const nextRowIndex = index + 1;
        const nextRowExists = this.model.dependants.length > nextRowIndex;

        if (!nextRowExists) {
          this.addDependant();
        }
      }
    }
  }

  addDependant() {
    this.model.dependants.push({
      relationship_type: '',
      full_name: '',
      passport_no: '',
      passport_exp_date: '',
      passport_issue_date: '',
      visa_no: '',
      visa_date: '',
      visa_expire_date: '',
    });
  }

  removeDependant(index: number) {
    this.model.dependants.splice(index, 1);
  }

  hasDependantData(dependant: any): boolean {
    return !!(
      dependant.relationship_type ||
      dependant.full_name?.trim() ||
      dependant.passport_no?.trim() ||
      dependant.passport_exp_date ||
      dependant.passport_issue_date ||
      dependant.visa_no?.trim() ||
      dependant.visa_date ||
      dependant.visa_expire_date
    );
  }

  createEmptyTraining() {
    return {
      training_name: '',
      training_date: '',
      training_type: '',
      certificate_name: '',
      certificate_date: '',
      certificate_no: '',
      certificate_expire_date: '',
    };
  }

  addTraining() {
    this.model.trainings.push(this.createEmptyTraining());
  }

  removeTraining(index: number) {
    if (this.model.trainings.length > 1) {
      this.model.trainings.splice(index, 1);
    }
  }

  onTrainingInputChange(index: number, field: string, value: any) {
    const isLastRow = index === this.model.trainings.length - 1;
    const currentTraining = this.model.trainings[index];

    if (isLastRow && this.hasTrainingData(currentTraining)) {
      this.addTraining();
    }
  }

  hasTrainingData(training: any): boolean {
    return !!(
      training.training_name ||
      training.training_date ||
      training.training_type ||
      training.certificate_name ||
      training.certificate_date ||
      training.certificate_no ||
      training.certificate_expire_date
    );
  }

  createEmptyOtherCard() {
    return {
      card_type: '',
      card_name: '',
      card_no: '',
      issue_date: '',
      expire_date: '',
    };
  }

  addOtherCard() {
    this.model.other_cards.push(this.createEmptyOtherCard());
  }

  removeOtherCard(index: number) {
    if (this.model.other_cards.length > 1) {
      this.model.other_cards.splice(index, 1);
    }
  }

  onCardInputChange(index: number, field: string, value: any) {
    const isLastRow = index === this.model.other_cards.length - 1;
    const currentCard = this.model.other_cards[index];

    if (isLastRow && this.hasCardData(currentCard)) {
      this.addOtherCard();
    }
  }

  hasCardData(card: any): boolean {
    return !!(
      card.card_type ||
      card.card_name ||
      card.card_no ||
      card.issue_date ||
      card.expire_date
    );
  }

  createEmptyIncrementDetail() {
    return {
      effective_date: '',
      pay_element_id: '',
      pay_element_code: '',
      pay_element_name: '',
      increment_amount: '',
      remarks: '',
    };
  }

  addIncrementDetail() {
    this.model.increment_details.push(this.createEmptyIncrementDetail());
  }

  removeIncrementDetail(index: number) {
    if (this.model.increment_details.length > 1) {
      this.model.increment_details.splice(index, 1);
    }
  }

  onIncrementInputChange(index: number, field: string, value: any) {
    this.model.increment_details[index][field] = value;

    const isLastRow = index === this.model.increment_details.length - 1;
    const currentIncrement = this.model.increment_details[index];

    if (isLastRow && this.hasIncrementData(currentIncrement)) {
      setTimeout(() => {
        this.addIncrementDetail();
      }, 100);
    }
  }

  hasIncrementData(increment: any): boolean {
    const fieldsToCheck = [
      'effective_date',
      'pay_element_id',
      'increment_amount',
      'remarks',
    ];
    return fieldsToCheck.some((field) => {
      const value = increment[field];
      return value !== '' && value != null && value !== undefined;
    });
  }
}
