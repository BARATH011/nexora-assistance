import { Component, OnInit, OnDestroy, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { AddInstallReqComponent } from 'src/app/service/install-req/add-install-req/add-install-req.component';
import { Subscription, merge } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { IconButtonService } from 'src/app/_services/icon-button.service';

@Component({
  selector: 'app-installation-request-items-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './installation-request-items-report.component.html',
  styleUrl: './installation-request-items-report.component.scss'
})
export class InstallationRequestItemsReportComponent implements OnInit, OnDestroy {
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

  branch_list: any[] = [];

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
    { key: 'item_no', display: 'Item No' },
    { key: 'item_name', display: 'Item Name' },
    { key: 'uom_name', display: 'UOM' },
    { key: 'so_qty', display: 'SO Qty', format: 'numberFormat' },
    { key: 'invoice_qty', display: 'Invoiced Qty', format: 'numberFormat' },
    { key: 'pending_qty', display: 'Pending Qty', format: 'numberFormat' },
    { key: 'motor_warranty', display: 'Motor Warranty', condition: (item: any) => item.motor_warranty !== 1 ? 'Yes' : 'No' },
    { key: 'motor_warranty_start_date', display: 'Motor Warranty Start Date', condition: (item: any) => item.motor_warranty !== 1 ? this.formatDate(item.motor_warranty_start_date) : '-' },
    { key: 'motor_warranty_end_date', display: 'Motor Warranty End Date', condition: (item: any) => item.motor_warranty !== 1 ? this.formatDate(item.motor_warranty_end_date) : '-' },
    { key: 'other_parts_warranty', display: 'Other Parts Warranty', condition: (item: any) => item.other_parts_warranty !== 1 ? 'Yes' : 'No' },
    { key: 'other_parts_warranty_start_date', display: 'Other Parts Warranty Start Date', condition: (item: any) => item.other_parts_warranty !== 1 ? this.formatDate(item.other_parts_warranty_start_date) : '-' },
    { key: 'other_parts_warranty_end_date', display: 'Other Parts Warranty End Date', condition: (item: any) => item.other_parts_warranty !== 1 ? this.formatDate(item.other_parts_warranty_end_date) : '-' },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    { key: 'remarks', display: 'Remarks' }
  ];

  options = { excel: true, title: 'Installation Request Items Report', is_grandTotal: false };

  private formatDate(value: any): string {
    return new DateFormatPipe().transform(value) ?? '-';
  }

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
      branch_location: [''],
      item_no: [''],
      sales_emp_id: [null],
      sales_emp_name: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Installation Request Items Report';
    this.loadDropdownData();
    this.applyFilters(this.filterForm);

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
        this.branch_list = list?.branchshowroom_list || list?.branch_list || [];
      },
      error: (err) => console.error('Failed to load dropdown data', err)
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

  openCustomerModal(): void {
    const opts: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindpartnerComponent, opts);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';

    modalRef.componentInstance.selectedWarehouse.subscribe((customer: any) => {
      if (customer) {
        this.filterForm.patchValue({
          customer_id: customer.id,
          customer_name: customer.code ? `${customer.code} - ${customer.name}` : customer.name
        });
      }
      modalRef.close();
    });
  }

  clearCustomer(): void {
    this.filterForm.patchValue({ customer_id: null, customer_name: '' });
  }

  openItemModal(): void {
    const opts: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FinditemComponent, opts);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 1;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item?.item_no) {
        this.filterForm.patchValue({ item_no: item.item_no });
      }
      modalRef.close();
    });
  }

  clearItemNo(): void {
    this.filterForm.patchValue({ item_no: '' });
  }

  openExecutiveModal(): void {
    const opts: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindempComponent, opts);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'AllEmployee';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item?.id) {
        this.filterForm.patchValue({
          sales_emp_id: item.sales_employee_id,
          sales_emp_name: item.sales_employee_name || `${item.first_name || ''} ${item.last_name || ''}`.trim()
        });
      }
      modalRef.close();
    });
  }

  clearExecutive(): void {
    this.filterForm.patchValue({ sales_emp_id: null, sales_emp_name: '' });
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
    this.enableFlg = 1;
    const f = filterForm.value;
    const payload = {
      startDate: f.startDate || null,
      endDate: f.endDate || null,
      status: f.status || 'All',
      customer_id: f.customer_id || null,
      branch_location: f.branch_location || null,
      item_no: f.item_no || null,
      sales_emp_id: f.sales_emp_id || null
    };

    this.apiService.post('reports/installation-request-items-reports', payload).subscribe(
      (data: any) => {
        const records = data?.data || [];
        records.forEach((item: any, index: number) => {
          if (!item.sno) {
            item.sno = index + 1;
          }
        });
        this.dataList = { records };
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
      customer_id: null,
      customer_name: '',
      branch_location: '',
      item_no: '',
      sales_emp_id: null,
      sales_emp_name: ''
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
    // resolve each header's `condition` into its own key path first — IconButtonService.exportToExcel
    // reads columns by raw header.key and knows nothing about the condition transform.
    const conditionHeaders = this.tableHeaders.filter((h: any) => typeof h.condition === 'function');
    const exportRows = conditionHeaders.length
      ? records.map((item: any) => {
          const clone = { ...item };
          conditionHeaders.forEach((h: any) => { clone[h.key] = h.condition(item); });
          return clone;
        })
      : records;
    const { startDate, endDate } = this.filterForm.value;
    this.iconButtonService.exportToExcel(exportRows, this.title || 'Installation Request Items Report', this.tableHeaders, 'date', startDate, endDate);
  }

  print(): void {
    window.print();
  }
}
