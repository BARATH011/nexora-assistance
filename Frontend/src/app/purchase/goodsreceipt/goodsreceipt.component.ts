import { ChangeDetectorRef, Component, NgZone, Input, ViewChild, TemplateRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewreceiptComponent } from './viewreceipt/viewreceipt.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddreceiptComponent } from './addreceipt/addreceipt.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
@Component({
  selector: 'purchase-receipt',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './goodsreceipt.component.html',
  styleUrl: './goodsreceipt.component.scss'
})
export class GoodsreceiptComponent {

  rowBtnConfig = [];
  private allowedEditUserIds = [1];
  @ViewChild('editWarningModal') editWarningModal!: TemplateRef<any>;
  tableHeaders = [
    { key: 'company_name', display: 'Company' },
    { key: 'receipt_no', display: 'Goods Receipt No' },
    {
      key: 'name',
      display: 'Name',
      format: 'codeIconName',
      getCode: (item: any) => item.vendor_code,
      getName: (item: any) => item.name,
      onclick: (item: any) => this.viewVendorHistory(item),
    },
    { key: 'receipt_date', display: 'Receipt Date', format: 'dateFormat' },
    // { key: 'mrs_no', display: 'MRS Ref' },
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
  //private menuId = 47; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  private refreshSub!: Subscription;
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
    private masterService: MasterdataService,
     private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private exportChoiceService: ExportChoiceService,
    private bpViewHandoff: BpViewHandoffService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getPrecepitDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
      this.refreshSub = this.tabService.refreshTabObservable.subscribe((key) => {
      if (key === 'purchase/receipt') {
        this.onFilterChanged(this.filter);
      }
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
    if (this.userPermissions?.is_edit && this.allowedEditUserIds.includes(this.userPermissions?.user_id)) {
      this.rowBtnConfig.push(
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.confirmEditItem(item),
          // no "disabled" callback -> enabled for Open, Closed, Cancelled, all statuses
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
    //   },
    // )
  }

  getAll() {
    this.apiService.get('purchasereceipt')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    // this.router.navigateByUrl('purchase/receipt/add');
    this.tabService.changeMenuType("Add " + this.title, AddreceiptComponent, 'purchase/receipt/add', 0 , this.menuId)

  }
  confirmEditItem(item: any) {
    const modalRef = this.mService.open(this.editWarningModal, {
      centered: true,
      backdrop: 'static',
      size: 'md'
    });

    modalRef.result.then(
      (confirmed) => {
        if (confirmed) {
          this.editItem(item);
        }
      },
      () => {
        // dismissed / cancelled — do nothing
      }
    );
  }

  editItem(item: any) {
    // this.router.navigateByUrl('purchase/receipt/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddreceiptComponent, 'purchase/receipt/edit/' + item.id, item.id, this.menuId)

  }

  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Receipt', item.id);
  }

  viewVendorHistory(item: any): void {
    const bpId = item.vendor_id || item.customer_id;
    if (!bpId) return;

    this.bpViewHandoff.set({
      bp_id: bpId,
      openTab: 'history'
    });

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit',
      bpId,
      18
    );
  }

  cancelItem(item: any) {

  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchasereceipt/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase receipt successfully deleted:', data);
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
    this.loadingService.show();
    this.apiService.post('purchasereceipt/search', filters)
      .subscribe({
        next: (data) => {
          this.dataList = data.data;
        },
        error: (error) => {
          console.error('Error generating PDF:', error);
          // Handle error (show toast/message)
        },
        complete: () => {
          this.loadingService.hide();
        }
      });

  }

  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'purchase_receipt', this.tableHeaders, 'Purchase Goods Receipt');
  }

    ngOnDestroy() {
    this.refreshSub?.unsubscribe();
  }

}
