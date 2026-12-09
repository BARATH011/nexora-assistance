import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddPayrollProcessComponent } from './add-payroll-process/add-payroll-process.component';
import { RouteResolverService } from 'src/app/_services/route-resolver.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-payroll-process',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './payroll-process.component.html',
  styleUrl: './payroll-process.component.scss'
})
export class PayrollProcessComponent {

  @Input() state: any;
  @Input('itemId') itemId!: number | String;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    }
  ];
  tableHeaders = [
    { key: 'process_no', display: 'No' },
    { key: 'employee_type.name', display: 'Emp Type' },
    { key: 'year', display: 'Year' },
    { key: 'pay_period_month', display: 'Pay Month' },
    { key: 'document_date', display: 'Doc Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
  ];
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  //title: any;
  modalRef: any;
  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  current_date: any;
  //private menuId = 126; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private routeResolverService: RouteResolverService,
    private tabService: TabService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getStartOfMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);

  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    //this.title = this.userPermissions.title;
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
    this.apiService.get('payrollprocess')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  async addNew() {
    //this.router.navigateByUrl('payroll/payroll-process/add');
    this.tabService.changeMenuType("Add " + this.title, AddPayrollProcessComponent, 'payroll/payroll-process/add', 0, this.menuId)

  }
  async editItem(item: any) {
    //  this.router.navigateByUrl('payroll/payroll-process/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddPayrollProcessComponent, 'payroll/payroll-process/edit' + item.id, item.id, this.menuId);
  }

  onFilterChanged(filters: any): void {

    this.apiService.post('payrollprocess/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }


}
