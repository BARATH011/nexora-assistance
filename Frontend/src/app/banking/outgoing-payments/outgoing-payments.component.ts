import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewOutgoingComponent } from './view-outgoing/view-outgoing.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddOutgoingComponent } from './add-outgoing/add-outgoing.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';

@Component({
  selector: 'app-outgoing-payments',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './outgoing-payments.component.html',
  styleUrl: './outgoing-payments.component.scss'
})
export class OutgoingPaymentsComponent {


  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  rowBtnConfig: any[] = [
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },
    {
      name: 'Download',
      class: 'btn-info',
      onclick: (item: any) => this.downloadItem(item)
    }
    // {
    //   name: 'Cancel',
    //   class: 'btn-warning',
    //   onclick: (item: any) => this.cancelItem(item)
    // },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteItem(item)
    // }
  ];
  tableHeaders = [
    { key: 'outgoing_no', display: 'Outgoing No' },
    {
      key: 'name',
      display: 'Name',
      format: 'codeIconName',
      getCode: (item: any) => {
        const match = item?.journal_remarks?.match(/Outgoing Payments\s*-\s*(\S+)/);
        return match ? match[1] : '';
      },
      // getName: (item: any) => item.name,
      getName: (item: any) => {
        const name = item?.name;
        if (!name || typeof name !== 'string') { return name; }
        // split on commas that are followed by a new account code (starts with a digit),
        // remove exact duplicates, then join back
        const parts = name.split(/,\s*(?=\d)/).map(p => p.trim());
        return Array.from(new Set(parts)).join(', ');
      },
      onclick: (item: any) => this.viewBpHistory(item)
    } as any,
    { key: 'gl_account', display: 'GL Account' },
    { key: 'gl_account_name', display: 'GL Account Name' },
    { key: 'posting_date', display: 'Posting Date', format: 'dateFormat' },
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
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //private menuId = 52; // The ID for this menu
  public userPermissions: any = {};
  // title: any;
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
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getOutgoingDataList().subscribe(dataList => {
      this.dataList = dataList;
    });

    // Enable Edit button only for specific user ids
    const currentUserId = this.userPermissions?.user_id;
    if (currentUserId === 1 || currentUserId === 21) {
      this.rowBtnConfig.unshift({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item)
      });
    }
  }


  getAll() {
    this.apiService.get('ioutgoingpayments')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    //this.router.navigateByUrl('payments/outgoing/add');
    this.tabService.changeMenuType("Add " + this.title, AddOutgoingComponent, 'payments/outgoing/add', 0, this.menuId)
  }
  editItem(item: any) {
    // this.router.navigateByUrl('payments/outgoing/edit/'+item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddOutgoingComponent, 'payments/outgoing/edit/' + item.id, item.id, this.menuId)
  }
  viewItem(item: any) {
    // const modalOptions = {
    //   // backdrop: 'static',
    //   keyboard: false,
    //   size: 'lg'
    // };
    // const modalRef = this.mService.open(ViewOutgoingComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.receipt_id = item.id;
    this.modalService.viewDocument('Outgoing Payment', item.id);
  }

  viewBpHistory(item: any) {
    const bpId = item?.vendor_id;
    if (!bpId) { return; }

    sessionStorage.setItem('bp_open_tab', 'history');

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit/' + bpId,
      bpId,
      18   // BP menuId, confirmed
    );
  }

  cancelItem(item: any) {

  }
  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchaseinvoice/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase enquiry successfully deleted:', data);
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

    this.apiService.post('outgoingpayments/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }

  downloadItem(item: any): void {

    this.iconButtonService.downloadPdf(item, 'outgoing_payment');

  }


}
