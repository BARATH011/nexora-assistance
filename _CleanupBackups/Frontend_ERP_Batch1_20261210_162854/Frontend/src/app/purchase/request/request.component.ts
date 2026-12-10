import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddrequestComponent } from './addrequest/addrequest.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'purchase-request',

  templateUrl: './request.component.html',
  styleUrl: './request.component.scss'
})
export class RequestComponent {


  rowBtnConfig = [];

  tableHeaders = [
    { key: 'company_name', display: 'Company' },
    { key: 'request_no', display: 'Request No' },
    { key: 'name', display: 'Description' },
    { key: 'request_date', display: 'Request Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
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
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,

    private userAccessService: UserAccessService,
    public tabService: TabService
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getPrequestDataList().subscribe(dataList => {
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
          disabled: (item: any) => item.status !== 'Open'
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
    this.apiService.get('purchaserequest')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    //this.router.navigateByUrl('purchase/request/add');
    this.tabService.changeMenuType("Add " + this.title, AddrequestComponent, 'purchase/request/add', 0, this.menuId)

  }
  editItem(item: any) {
    //this.router.navigateByUrl('purchase/request/edit/'+item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddrequestComponent, 'purchase/request/edit/' + item.id, item.id, this.menuId)

  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchaserequest/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase request successfully deleted:', data);
          this.dataList = data.data;
          // Remove the item from the array
          // this.dataList.splice(index, 1);
          // Ensure change detection picks up the change
          this.dataList = [...this.dataList];
        },
        error => {
          // Handle error scenario
          console.error('Error deleting item:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {

    this.apiService.post('purchaserequest/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }


}
