import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';
import { TreeNode } from 'src/app/_interface/tree-node';
import { TreeNodeComponent } from 'src/app/tree-node/tree-node.component';
import { AddempComponent } from './addemp/addemp.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service'; 

 
@Component({
  selector: 'app-employees',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './employees.component.html',
  styleUrl: './employees.component.scss'
})
export class EmployeesComponent {

  rowBtnConfig = [
  ];

  tableHeaders = [
    { key: 'first_name', display: 'Emp Name',  condition: (item: any) => item.first_name + " " + (item.last_name ? item.last_name : "")},
    { key: 'emp_code', display: 'Emp Code' },
    // { key: 'job_title', display: 'Job Title' },
    { key: 'is_active', display: 'Status', condition: (item: any) => item.is_active === 1 ? 'Active' : 'Inactive' },
     { key: 'department_name', display: 'Department' },
  ];

  exportHeaders: any[] = [
    { key: 'emp_name', display: 'Employee Name', condition: (item: any) => [item.first_name, item.middle_name, item.last_name].filter(Boolean).join(' ') || item.name || '' },
    { key: 'emp_no', display: 'Employee ID', condition: (item: any) => item.emp_no || item.emp_code || '' },
    { key: 'ex_emp_no', display: 'Ex Employee Detail' },
    { key: 'off_phone', display: 'Personal Mobile No' },
    { key: 'department_name', display: 'Department' },
    { key: 'position_name', display: 'Position' },
    { key: 'mobile_no', display: 'Office Mobile No' },
    { key: 'company_branch_name', display: 'Company Branch' },
    { key: 'manager_name', display: 'HOD' },
    { key: 'branch_name', display: 'Branch' },
    { key: 'home_phone', display: 'Home Mobile' },
    { key: 'user_name', display: 'Username', condition: (item: any) => item.user_name || item.user_code || '' },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'email_id', display: 'Office E-mail' },
    { key: 'emp_type_name', display: 'Employee Type' },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;

  public userPermissions: any = {};
  public buttonConfig: any = {};
 @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

options = { excel: true, title: 'Employee', search: true, exportHeaders: this.exportHeaders };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
     private tabService: TabService,
     private loadingService: LoadingService 
  ) { }

  ngOnInit() {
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
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('employees')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching employees:', error);
        }
      );
}
  addNew() {
   // this.router.navigateByUrl('masters/employees/add');
   this.tabService.changeMenuType("Add " + this.title, AddempComponent, 'masters/employees/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('masters/employees/edit/' + item.id);
     this.tabService.changeMenuType("Edit " + this.title, AddempComponent, 'masters/employees/edit/' + item.id, item.id, this.menuId)
  }



}
