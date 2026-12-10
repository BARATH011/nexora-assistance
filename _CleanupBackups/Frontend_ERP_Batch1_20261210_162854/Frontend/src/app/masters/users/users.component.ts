import { Component, ElementRef, Inject, Input, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddComponent } from 'src/app/users/add/add.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { AdduserComponent } from './adduser/adduser.component';
import { EditUseraccessComponent } from 'src/app/settings/user-access-settings/edit-useraccess/edit-useraccess.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LoadingService } from 'src/app/_services/loading.service';
@Component({
  selector: 'app-users',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss'
})

export class UsersComponent {
  @ViewChild('addComponent', { static: true }) addComponent: AddComponent;
  // buttonConfig =      {
  //   name: 'Add New',
  //   onclickevent: () => this.addNew()
  // };
  rowBtnConfig = [
    //   {
    //     name: 'Edit',
    //     class: 'btn-primary',
    //     onclick: (item: any) => this.editItem(item)
    //   },
    //   {
    //     name: 'User Access',
    //     class: 'btn-primary',
    //     onclick: (item: any) => this.editUserAccess(item)
    //   }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'code', display: 'User Code' },
    { key: 'name', display: 'User Name' },
    { key: 'email', display: 'Email' },
    { key: 'department.name', display: 'Department' },
    { key: 'branch', display: 'Branch' },
    //{key:'status', display:'Status'},
  ];
  model: any = {
    username: 'bala@gmail.com',
    password: '123456'
  };
  loading = false;
  returnUrl: string | undefined;

  dataList: any = []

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
  //private menuId = 11; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //public rowBtnConfig:any = [];
  @Input() htmlContent: string;
  modalRef: any;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  options: { excel: boolean; title: any; search:boolean };
  //title: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private userAccessService: UserAccessService,
    private masterService: MasterdataService,
    private loadingService: LoadingService
    // @Inject('tabState') private tabState: any
  ) {
    // this.state = tabState || {};
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;

    // Configure button visibility based on user permissions
    this.configureButtons();
    this.options = { excel: true, title: this.title, search:true };

    this.getUsers();
    this.masterService.getUserDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    // console.log(this.userPermissions);
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        class: 'btn-primary',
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
          visible: this.userPermissions?.is_edit || false
        },
        {
          name: 'User Access',
          class: 'btn-primary',
          onclick: (item: any) => this.editUserAccess(item),
          visible: this.userPermissions?.is_edit || false
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }

  }

  getUsers() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('users')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching users:', error);
        }
      );
  }


  onEmployeeChange(event: any) {
    // Handle the event here
    console.log(JSON.stringify(event.target.value)); // Access the selected value
    let empId = event.target.value
    for (var i = 0; i < this.dataList.length; i++) {
      if (this.dataList[i].id == empId) {
        let selectedEmployee = this.dataList[i];
        this.model.emp_name = selectedEmployee.emp_name;
        this.model.email = selectedEmployee.email;
        this.model.mobile = selectedEmployee.mobile;
        this.model.mobile_device_id = selectedEmployee.mobile_device_id;
      }
    }

  }

  // addNew(){

  //   //this.modal.alertModal('Warning','Please select taxprovider');
  //   //let content = "<app-add></app-add>";
  //  // this.htmlContent = this.addComponent.getContent();
  //   this.modalService.showStaticModal('lg','Add User', AddComponent);
  //  // //this.modal.open(AddComponent)
  //   //this.router.navigate(['/users/add']);
  // }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AdduserComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AdduserComponent);
    this.modalRef.componentInstance.itemId = item;
  }

  editUserAccess(item: any) {
    this.modalRef = this.modalService.showStaticModal('xl', 'Edit Item', EditUseraccessComponent);
    this.modalRef.componentInstance.itemId = item;
  }




  canViewUsers() {
    return this.userAccessService.getPermissionForMenu('Users')?.canView;
  }

  canAddNewUsers() {
    return this.userAccessService.getPermissionForMenu('Users')?.canAddNew;
  }

  canEditUsers() {
    return this.userAccessService.getPermissionForMenu('Users')?.canEdit;
  }

}

