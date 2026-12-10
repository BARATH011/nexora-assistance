import { Component, OnInit, OnDestroy, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { AddInstallReqComponent } from 'src/app/service/install-req/add-install-req/add-install-req.component';
import { Subscription, merge } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { IconButtonService } from 'src/app/_services/icon-button.service';
@Component({
  selector: 'app-installation-request-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './installation-request-report.component.html',
  styleUrl: './installation-request-report.component.scss'
})
export class InstallationRequestReportComponent implements OnInit, OnDestroy {
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  public userPermissions: any = {};
  filterForm: FormGroup;
  dataList: any = { records: [] };
  enableFlg = 0;
  dateError: string = '';
  // NEW: branch list for the dropdown
  branch_list: any[] = [];

  // NEW: free-text filter for the small search box on the table
  searchText = '';

  statusList = ['Open', 'In Progress', 'Completed', 'Closed', 'Cancelled'];

  tableHeaders = [
    {
      key: 'request_no', display: 'Request No', format: 'iconView',
      onclick: (item: any) => this.viewInstallationRequest(item)
    },
    { key: 'request_date', display: 'Request Date', format: 'dateFormat' },
    {
      key: 'customer_name', display: 'Customer', format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.customer_name,
      onclick: (item: any) => { if (item.customer_id) this.modalService.viewDocument('Customer', item.customer_id); }
    },
    { key: 'branch_location', display: 'Branch' },
    { key: 'status', display: 'Status' },
    { key: 'priority', display: 'Priority' },
    { key: 'required_installation_date', display: 'Required Installation Date', format: 'dateFormat' },
    // {
    //   key: 'sales_order_no', display: 'Sales Order No', format: 'iconView',
    //   onclick: (item: any) => { if (item.sales_order_id) this.modalService.viewDocument('Sales Orders', item.sales_order_id); }
    // },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    {
      key: 'invoice_no', display: 'Invoice No'
      // , format: 'iconView',
      // onclick: (item: any) => { if (item.invoice_id) this.modalService.viewDocument('Sales Invoice', item.invoice_id); }
    },
    { key: 'service_engineer', display: 'Service Engineer' },
    { key: 'team_lead', display: 'Team Lead' }
  ];

  options = { excel: true, title: 'Installation Request Report', is_grandTotal: false };

  private filterSub?: Subscription;

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private modalService: ModalService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private iconButtonService: IconButtonService
  ) {
    this.filterForm = this.fb.group({
      startDate: [this.apiService.getPrevMonth()],
      endDate: [this.apiService.getCurrentDate()],
      status: ['All'],
      customer_id: [null],
      customer_name: [''],
      branch_location: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Installation Request Report';
    this.loadDropdownData();

    // Auto-apply on any filter change EXCEPT startDate/endDate — a date
    // field fires a value change as soon as you browse the native picker's
    // month/year, even without picking a day, so date changes only apply
    // via the Apply/OK button instead of auto-triggering.
    const autoApplyChanges = Object.keys(this.filterForm.controls)
      .filter(key => key !== 'startDate' && key !== 'endDate')
      .map(key => this.filterForm.get(key)!.valueChanges);

    this.filterSub = merge(...autoApplyChanges).pipe(debounceTime(300)).subscribe(() => {
      this.applyFilters(this.filterForm);
    });
  }

  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
  }

  private loadDropdownData(): void {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (data: any) => {
        const list = data?.data;
        this.branch_list = list?.company_list || [];
      },
      error: (err) => console.error('Failed to load dropdown data', err)
    });
  }

  openCustomerModal(): void {
    const opts: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindpartnerComponent, opts);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';

    modalRef.componentInstance.selectedWarehouse.subscribe((customer: any) => {
      if (customer) {
        this.filterForm.patchValue({
          customer_id: customer.id,
          customer_name: customer.code
            ? `${customer.code} - ${customer.name}`
            : customer.name
        });
      }
      modalRef.close();
    });
  }

  viewInstallationRequest(item: any): void {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal'
    };
    const modalRef = this.mService.open(AddInstallReqComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item.id;
    modalRef.componentInstance.title = 'View Installation Request';
    modalRef.componentInstance.menuId = this.menuId;
  }

  viewCustomer(): void {
    const id = this.filterForm.get('customer_id')?.value;
    if (!id) return;

    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl', backdrop: 'static', keyboard: false
    });
    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = id;
  }

  validateDates(): void {
    this.dateError = '';
    const { startDate, endDate } = this.filterForm.value;
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      this.dateError = 'End Date must be greater than or equal to Start Date.';
    }
  }

  applyFilters(filterForm: FormGroup): void {
    this.validateDates();
    if (this.dateError) {
      this.toastr.error(this.dateError, 'Validation Error');
      return;
    }
    this.loadingService.show();
    this.apiService.post('reports/installation-request-reports', filterForm.value).subscribe(
      (data: any) => {
        this.enableFlg = 1;
        this.dataList = { records: data.data || [] };
        this.dataList.records.forEach((item: any, index: number) => {
              if (!item.sno) {
                item.sno = index + 1;
              }
            });
        this.loadingService.hide();
      },
      error => {
        console.error('Error applying filters:', error);
        this.loadingService.hide();
      }
    );
  }

  resetFilters(): void {
    this.filterForm.reset({
      startDate: this.apiService.getPrevMonth(),
      endDate: this.apiService.getCurrentDate(),
      status: 'All',
      customer_name: '',
      branch_location: ''
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList = { records: [] };
  }
  exportToExcel(): void {
    const records = this.dataList?.records || [];
    if (!records.length) {
      this.toastr.info('No data available to export', 'Export');
      return;
    }
    const { startDate, endDate } = this.filterForm.value;
    this.iconButtonService.exportToExcel(records, this.title || 'Installation Request Report', this.tableHeaders, 'date', startDate, endDate);
  }
  print(): void {
    window.print();
  }
  generatePDF(): void {
    // wire to your existing iconButtonService.downloadPdf if preferred
  }
}
