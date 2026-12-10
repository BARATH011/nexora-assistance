import { ChangeDetectorRef, Component, NgZone, Input, ViewChild, TemplateRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal,NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UsersService } from 'src/app/_services/users.service';
import { AddserviceinvoiceComponent } from './add-service-invoice/add-service-invoice.component';

@Component({
  selector: 'service-invoice',
  templateUrl: './service-invoice.component.html',
  styleUrl: './service-invoice.component.scss'
})
export class ServiceInvoiceComponent {

  rowBtnConfig: any[] = [];

  @ViewChild('editWarningModal') editWarningModal!: TemplateRef<any>;

  // Payment frequency ids map to display labels here since the list stores
  // the raw id ('full' / 'monthly' / etc.) — keep this in sync with
  // payment_frequency_list in the add/edit component.
  paymentFrequencyLabels: { [key: string]: string } = {
    full: 'Full Payment',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    half_yearly: 'Half Yearly'
  };

  tableHeaders = [
    { key: 'service_invoice_no', display: 'Invoice No' },
    { key: 'name', display: 'Customer' },
    // { key: 'gl_account_display', display: 'G/L Account' },
    // { key: 'payment_frequency_display', display: 'Payment Frequency' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
    { key: 'total', display: 'Total', format: 'numberFormat' },
    { key: 'status', display: 'Status' },
  ];

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private alertService: AlertService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private masterService: MasterdataService,
    private userService: UsersService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    const startDate = this.apiService.getPrevMonth();
    const endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    this.onFilterChanged(this.filter);
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }

    const loggedInUserId = this.userService.getLoggedInUserId();
    const allowedEditUserIds = [1, 21];

    if (this.userPermissions?.is_edit && allowedEditUserIds.includes(loggedInUserId)) {
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.confirmEditItem(item),
        disabled: (item: any) => item.status !== 'Open'
      });
    }

    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-primary',
        onclick: (item: any) => this.viewItem(item),
      });
      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item),
      });
    }
  }

  getPaymentFrequencyLabel(id: any): string {
    return this.paymentFrequencyLabels[id] || id || '';
  }

  private mapAdditionalFields(response: any): any {
    if (!response) return response;

    const isArray = Array.isArray(response);
    const records = isArray ? response : response.records;

    if (!Array.isArray(records)) return response;

    const mappedRecords = records.map((item: any) => ({
      ...item,
      gl_account_display: item.gl_account_no ? `${item.gl_account_no} - ${item.gl_account_name || ''}` : (item.gl_account_name || ''),
      payment_frequency_display: this.getPaymentFrequencyLabel(item.payment_frequency)
    }));

    return isArray ? mappedRecords : { ...response, records: mappedRecords };
  }

  getAll() {
    this.loadingService.show();
    this.apiService.get('serviceinvoice')
      .subscribe(
        data => {
          this.dataList = this.mapAdditionalFields(data.data);
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }

  addNew() {
    this.tabService.changeMenuType("Add " + this.title, AddserviceinvoiceComponent, 'service/service-invoice/add', 0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, AddserviceinvoiceComponent, 'service/service-invoice/edit/' + item.id, item.id, this.menuId);
  }

     viewItem(item: any) {
      const modalOptions: NgbModalOptions = {
        size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal',
      };
      const modalRef = this.mService.open(AddserviceinvoiceComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.viewMode = true;
      modalRef.componentInstance.itemId = item.id;
      modalRef.componentInstance.title = 'View Service Invoice';
      modalRef.componentInstance.menuId = this.menuId;
    }

  cancelItem(item: any) {

  }

  onFilterChanged(filters: any): void {
    this.filter = { ...filters };
    this.loadingService.show();
    this.apiService.post('serviceinvoice/search', filters)
      .subscribe(
        data => {
          this.dataList = this.mapAdditionalFields(data.data);
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }

  downloadItem(item: any) {
    this.iconButtonService.downloadPdf(item, 'service_invoice');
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
}