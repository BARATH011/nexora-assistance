import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
// import { EmployeeTypeComponent as AddEmployeeTypeComponent } from './add-employee-type/add-employee-type.component';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddEmployeeTypeComponent } from './add-employee-type/add-employee-type.component';

@Component({
  selector: 'app-employee-type',
  templateUrl: './employee-type.component.html',
  styleUrl: './employee-type.component.scss'
})
export class EmployeeTypeComponent {
  rowBtnConfig = [];
  tableHeaders = [
    { key: 'name', display: 'Employee Type Name' },
    { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private masterService: MasterdataService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    this.title = this.userPermissions.title;

    this.configureButtons();

    this.getAll();
    this.masterService.getEmployeeTypeDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    console.log(this.userPermissions);

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }

   
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
      ];
    }
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('employeetype')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching employee types:', error);
        }
      );
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add Employee Type', AddEmployeeTypeComponent);
  }

  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('md', 'Edit Employee Type', AddEmployeeTypeComponent);
    this.modalRef.componentInstance.itemId = item;
  }
}