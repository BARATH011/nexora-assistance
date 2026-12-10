import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';

import { UserAccessService } from 'src/app/_services/user-access.service';

import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AddAdvancePaymentComponent } from './add-advance-payment/add-advance-payment.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-advance-payment',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './advance-payment.component.html',
  styleUrl: './advance-payment.component.scss'
})
export class AdvancePaymentComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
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
    { key: 'company_name', display: 'Company' },
    { key: 'invoice_no', display: 'Inovice No' },
    { key: 'name', display: 'Name' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
    { key: 'narration', display: 'Comments' },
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
 // private menuId = 4171; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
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
    private userAccessService: UserAccessService,
    public tabService: TabService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
     private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getStartOfMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
     this.masterService.getPurchaseAdvanceDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }


  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }
    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push(
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
          disabled: (item: any) => item.status !== 'Open'
        })

    }
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push(
        {
          name: 'View',
          class: 'btn-primary',
          onclick: (item: any) => this.viewItem(item),
        })
      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item),
      })

    }
    // this.rowBtnConfig.push(
    //   {
    //     name: 'Cancel',
    //     class: 'btn-warning',
    //     onclick: (item: any) => this.cancelItem(item)
    //   },)
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('purchaseadvancepay')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching purchase invoices:', error);
        }
      );
  }
  addNew() {
    // this.router.navigateByUrl('purchase/invoice/add');
    this.tabService.changeMenuType("Add " + this.title, AddAdvancePaymentComponent, 'purchase/advancepay/add', 0, this.menuId)

  }
  editItem(item: any) {
   // alert(item.id)
    //this.router.navigateByUrl('purchase/invoice/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddAdvancePaymentComponent, 'purchase/advancepay/edit/' + item.id, item.id, this.menuId)

  }
  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Advance', item.id);
  }

  cancelItem(item: any) {

  }
  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchaseadvancepay/delete/' + item_id)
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
    this.loading = true;
    this.loadingService.show();

    this.apiService.post('purchaseadvancepay/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering purchase invoices:', error);
        }
      );
  }
  downloadItem(item: any) {
    //this.iconButtonService.viewReport(item, '/reports/purchase-invoice');
    this.iconButtonService.downloadPdf(item, 'purchase_advance');
  }

}
