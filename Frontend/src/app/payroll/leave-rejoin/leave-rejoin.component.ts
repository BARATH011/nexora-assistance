import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddLeaveRejoinComponent } from './add-leave-rejoin/add-leave-rejoin.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
@Component({
  selector: 'app-leave-rejoin',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './leave-rejoin.component.html',
  styleUrl: './leave-rejoin.component.scss'
})
export class LeaveRejoinComponent {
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
    // {key:'id', display:'#' },
    { key: 'rejoin_no', display: 'App No' },
    { key: 'employee.name', display: 'Emp Name' },
    { key: 'leave_app.application_no', display: 'Leave App No' },
    { key: 'document_date', display: 'Doc Date', format: 'dateFormat' },
    { key: 'rejoin_date', display: 'Rejoin Date', format: 'dateFormat' },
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
 // private menuId = 120; // The ID for this menu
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
     private masterService: MasterdataService,
    private userAccessService: UserAccessService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getStartOfMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getLeaveRejoinDataList().subscribe(dataList => {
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
    this.apiService.get('leaverejoin')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    
    //this.router.navigateByUrl('payroll/leave-app/add');
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl',
    };
    const modalRef = this.mService.open(AddLeaveRejoinComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = '';
  }
  editItem(item: any) {
     
    // this.router.navigateByUrl('payroll/leave-app/edit/' + item.id);
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(AddLeaveRejoinComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item.id;
  }

  onFilterChanged(filters: any): void {

    this.apiService.post('leaverejoin/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }


}
