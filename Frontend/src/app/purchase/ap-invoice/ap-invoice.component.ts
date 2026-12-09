import { ChangeDetectorRef, Component, NgZone, Input, ViewChild, TemplateRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewinvoiceComponent } from './viewinvoice/viewinvoice.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddinvoiceComponent } from './addinvoice/addinvoice.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { Subscription } from 'rxjs';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
@Component({
  selector: 'purchase-invoice',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './ap-invoice.component.html',
  styleUrl: './ap-invoice.component.scss'
})
export class ApInvoiceComponent {


  rowBtnConfig = [];
  private allowedEditUserIds = [1];
  @ViewChild('editWarningModal') editWarningModal!: TemplateRef<any>;
  tableHeaders = [


    { key: 'company_name', display: 'Company' },
    { key: 'invoice_no', display: 'Inovice No' },
    {
      key: 'name',
      display: 'Name',
      format: 'codeIconName',
      getCode: (item: any) => item.vendor_code,
      getName: (item: any) => item.name,
      onclick: (item: any) => this.viewVendorHistory(item),
    },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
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
  // private menuId = 48; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
  private refreshSub!: Subscription;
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
    private masterService: MasterdataService,
    private exportChoiceService: ExportChoiceService,
    private loadingService: LoadingService,
    private bpViewHandoff: BpViewHandoffService
  ) { }

  ngOnInit() {
    this.configureButtons();
    let currentDate = new Date();
    let prevMonthDate = new Date(currentDate);
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
    let startDate = prevMonthDate.toISOString().slice(0, 10);
    let endDate = currentDate.toISOString().slice(0, 10);
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.refreshSub = this.tabService.refreshTabObservable.subscribe((key) => {
      if (key === 'purchase/invoice') {
        this.onFilterChanged(this.filter);
      }
    });
  }

  ngOnDestroy() {
    this.refreshSub?.unsubscribe();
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
    if (this.userPermissions?.is_edit && this.allowedEditUserIds.includes(this.userPermissions?.user_id)) {
      this.rowBtnConfig.push(
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.confirmEditItem(item),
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

    this.apiService.get('purchaseinvoice')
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
    this.tabService.changeMenuType("Add " + this.title, AddinvoiceComponent, 'purchase/invoice/add', 0, this.menuId)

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
    //this.router.navigateByUrl('purchase/invoice/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddinvoiceComponent, 'purchase/invoice/edit/' + item.id, item.id, this.menuId)

  }
  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Invoice', item.id);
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
    this.loading = true;
    this.loadingService.show();

    this.apiService.post('purchaseinvoice/search', filters)
      .subscribe(
        data => {
          this.zone.run(() => {
            this.dataList = data.data;
            this.loading = false;
            this.loadingService.hide();
            this.cdr.detectChanges();
          });
        },
        error => {
          this.zone.run(() => {
            this.loading = false;
            this.loadingService.hide();
            console.error('Error filtering purchase invoices:', error);
          });
        }
      );
  }
  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'purchase_invoice', this.tableHeaders, 'Purchase Invoice');
  }

}
