import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
//import { ViewOutgoingComponent } from './view-outgoing/view-outgoing.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
//import { AddOutgoingComponent } from './add-outgoing/add-outgoing.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { AddOutgoingComponent } from 'src/app/banking/outgoing-payments/add-outgoing/add-outgoing.component';
import { AddPaymentsChkComponent } from './add-payments-chk/add-payments-chk.component';

@Component({
  selector: 'app-payments-chk',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './payments-chk.component.html',
  styleUrl: './payments-chk.component.scss'
})
export class PaymentsChkComponent {
  //public buttonConfig: any = {};

  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      onclick: (item: any) => this.editItem(item)
    },
    // {
    //   name: 'View',
    //   class: 'btn-info',
    //   onclick: (item: any) => this.viewItem(item)
    // },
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
    { key: 'chkpayment_no', display: 'Check Payment No' },
    { key: 'posting_date', display: 'Posting Date',format: 'dateFormat' },
    { key: 'vendor_name', display: 'Vendor' },
    { key: 'amount_due', display: 'Amount Due' },
    { key: 'account_id', display: 'Account No' },
    { key: 'branch', display: 'Branch' },
    { key: 'endors', display: 'Endorsed By' },
    { key: 'check_no', display: 'Check No' },
    { key: 'type', display: 'Type' },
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
    type: 'All',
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
     this.masterService.getpaymentChkDataList().subscribe(dataList => {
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

      ];
    }

    // if (this.userPermissions?.is_view) {
    //   this.rowBtnConfig.push({
    //     name: 'View',
    //     class: 'btn-primary',
    //     onclick: (item: any) => this.viewItem(item),
    //   })
    //   this.rowBtnConfig.push({
    //     name: 'Download',
    //     class: 'btn-primary',
    //     onclick: (item: any) => this.downloadItem(item),
    //   })

    // }
  }
getAll() {
  this.apiService.get('paymentcheck').subscribe({
    next: (res: any) => {
      console.log('✅ API response:', res);

      this.zone.run(() => {
        this.dataList = [...res.data]; // create new array ref
        console.log('Updated dataList:', this.dataList);
        this.cdr.detectChanges();      // force CD
      });
    },
    error: (err) => {
      console.error('❌ Error fetching data:', err);
      this.toastr.error('Failed to load data');
    }
  });
}

  addNew() {
    //this.router.navigateByUrl('payments/outgoing/add');
    this.tabService.changeMenuType("Add " + this.title, AddPaymentsChkComponent, 'payments-chk/add', 0, this.menuId)
  }
  editItem(item: any) {
    //alert(item.id)
    // this.router.navigateByUrl('payments/outgoing/edit/'+item.id);

        this.tabService.changeMenuType("Edit " + this.title, AddPaymentsChkComponent, 'payments-chk/edit/' + item.id, item.id, this.menuId);

    //this.tabService.changeMenuType("Edit " + this.title, AddPaymentsChkComponent, 'payments-chk/edit/' + item.id, item.id, this.menuId)
  }
  // viewItem(item: any) {
  //   // const modalOptions = {
  //   //   // backdrop: 'static',
  //   //   keyboard: false,
  //   //   size: 'lg'
  //   // };
  //   // const modalRef = this.mService.open(ViewOutgoingComponent, modalOptions);
  //   // modalRef.componentInstance.modalRef = modalRef;
  //   // modalRef.componentInstance.receipt_id = item.id;
  //     this.modalService.viewDocument('Outgoing Payment', item.id);
  // }

  cancelItem(item: any) {

  }
  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('paymentcheck/delete/' + item_id)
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

    this.apiService.post('paymentcheck/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }

}
