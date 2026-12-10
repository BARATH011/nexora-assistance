import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewIncomingComponent } from './view-incoming/view-incoming.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddIncomingComponent } from './add-incoming/add-incoming.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
@Component({
  selector: 'app-incoming-payments',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './incoming-payments.component.html',
  styleUrl: './incoming-payments.component.scss'
})
export class IncomingPaymentsComponent {


  // buttonConfig = {
  //   name: 'Add New',
  //   onclickevent: () => this.addNew()
  // };
  // rowBtnConfig = [
  //   {
  //     name: 'Edit',
  //     class: 'btn-primary',
  //     onclick: (item: any) => this.editItem(item)
  //   },
  //   {
  //     name: 'View',
  //     class: 'btn-info',
  //     onclick: (item: any) => this.viewItem(item)
  //   },
  //     {
  //   name: 'Download',
  //   class: 'btn-info', 
  //   onclick: (item: any) => this.downloadItem(item)
  // }
  //   // {
  //   //   name: 'Cancel',
  //   //   class: 'btn-warning',
  //   //   onclick: (item: any) => this.cancelItem(item)
  //   // },
  //   // {
  //   //   name: 'Delete',
  //   //   class: 'btn-danger',
  //   //   onclick: (item: any) => this.deleteItem(item)
  //   // }
  // ];
  buttonConfig: any = null;
  rowBtnConfig: any[] = [];
  tableHeaders = [
    { key: 'incoming_no', display: 'Incoming No' },
    {
      key: 'name',
      display: 'Name',
      format: 'codeIconName',
      getCode: (item: any) => {
        const match = item?.journal_remarks?.match(/Incoming Payments\s*-\s*(\S+)/);
        return match ? match[1] : '';
      },
      getName: (item: any) => item.name,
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
  //private menuId = 51; // The ID for this menu
  public userPermissions: any = {};
  //title: any;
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
    private tabService: TabService,
    private iconButtonService: IconButtonService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
    this.buildButtonConfigs();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getIncomingDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }
  buildButtonConfigs(): void {
    const perms = this.userPermissions || {};

    this.buttonConfig = perms.is_addnew
      ? { name: 'Add New', onclickevent: () => this.addNew() }
      : null;

    this.rowBtnConfig = [];

    if (perms.is_edit) {
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item)
      });
    }

    if (perms.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-info',
        onclick: (item: any) => this.viewItem(item)
      });
      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-info',
        onclick: (item: any) => this.downloadItem(item)
      });
    }
  }


  getAll() {
    this.apiService.get('incomingpayments')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    //this.router.navigateByUrl('payments/incoming/add');
    this.tabService.changeMenuType("Add " + this.title, AddIncomingComponent, 'payments/incoming/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('payments/incoming/edit/'+item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddIncomingComponent, 'payments/incoming/edit/' + item.id, item.id, this.menuId)
  }
  viewItem(item: any) {
    // const modalOptions = {
    //   // backdrop: 'static',
    //   keyboard: false,
    //   size: 'lg'
    // };
    // const modalRef = this.mService.open(ViewIncomingComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.receipt_id = item.id;
    this.modalService.viewDocument('Incoming Payment', item.id);
  }

  // viewBpHistory(item: any) {
  //   const bpId = item?.bp_id ?? item?.customer_id ?? item?.card_id;
  //   if (!bpId) { return; }

  //   sessionStorage.setItem('bp_open_tab', 'history');

  //   this.tabService.changeMenuType(
  //     'Edit Business Partner',
  //     AddpartnerComponent,
  //     'masters/businesspartner/edit/' + bpId,
  //     bpId,
  //     18   
  //   );
  // }
  viewBpHistory(item: any) {
    const bpId = item?.vendor_id;
    if (!bpId) { return; }

    sessionStorage.setItem('bp_open_tab', 'history');

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit/' + bpId,
      bpId,
      18   // BP menuId, confirmed earlier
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

    this.apiService.post('incomingpayments/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }

    downloadItem(item: any): void {

  this.iconButtonService.downloadPdf(item, 'incoming_payment');

}


}
