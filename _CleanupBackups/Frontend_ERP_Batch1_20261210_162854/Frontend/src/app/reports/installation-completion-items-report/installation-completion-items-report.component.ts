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
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { AddInstallCompletionComponent } from 'src/app/service/install-completion/add-install-completion/add-install-completion.component';
import { AddInstallReqComponent } from 'src/app/service/install-req/add-install-req/add-install-req.component';
import { Subscription, merge } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-installation-completion-items-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './installation-completion-items-report.component.html',
  styleUrl: './installation-completion-items-report.component.scss'
})
export class InstallationCompletionItemsReportComponent implements OnInit, OnDestroy {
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
      key: 'completion_num', display: 'Completion No', format: 'iconView',
      onclick: (item: any) => this.viewInstallationCompletion(item)
    },
    { key: 'completion_date', display: 'Completion Date', format: 'dateFormat' },
    {
      key: 'customer_name', display: 'Customer', format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.customer_name,
      onclick: (item: any) => { if (item.customer_id) this.modalService.viewDocument('Customer', item.customer_id); }
    },
    { key: 'branch_location', display: 'Branch' },
    { key: 'status', display: 'Status' },
    {
      key: 'installation_request_num', display: 'Installation Request No', format: 'iconView',
      onclick: (item: any) => { if (item.installation_request_id) this.viewInstallationRequest(item.installation_request_id); }
    },
    { key: 'engineer_name', display: 'Engineers' },
    { key: 'team_lead_name', display: 'Team Lead' },
    { key: 'item_no', display: 'Item No' },
    { key: 'item_name', display: 'Item Name' },
    { key: 'uom_name', display: 'UOM' },
    // { key: 'so_qty', display: 'SO Qty', format: 'numberFormat' },
    { key: 'invoice_qty', display: 'Invoiced Qty', format: 'numberFormat' },
    { key: 'installed_qty', display: 'Installed Qty', format: 'numberFormat' },
    { key: 'pending_qty', display: 'Pending Qty', format: 'numberFormat' },
    { key: 'motor_warranty', display: 'Motor Warranty', condition: (item: any) => item.motor_warranty !== 1 ? 'Yes' : 'No' },
    { key: 'motor_warranty_start_date', display: 'Motor Warranty Start Date', condition: (item: any) => item.motor_warranty !== 1 ? this.formatDate(item.motor_warranty_start_date) : '-' },
    { key: 'motor_warranty_end_date', display: 'Motor Warranty End Date', condition: (item: any) => item.motor_warranty !== 1 ? this.formatDate(item.motor_warranty_end_date) : '-' },
    { key: 'other_parts_warranty', display: 'Other Parts Warranty', condition: (item: any) => item.other_parts_warranty !== 1 ? 'Yes' : 'No' },
    { key: 'other_parts_warranty_start_date', display: 'Other Parts Warranty Start Date', condition: (item: any) => item.other_parts_warranty !== 1 ? this.formatDate(item.other_parts_warranty_start_date) : '-' },
    { key: 'other_parts_warranty_end_date', display: 'Other Parts Warranty End Date', condition: (item: any) => item.other_parts_warranty !== 1 ? this.formatDate(item.other_parts_warranty_end_date) : '-' },
    { key: 'installation_start_date', display: 'Start Date', format: 'dateFormat' },
    { key: 'installation_end_date', display: 'End Date', format: 'dateFormat' },
    { key: 'remarks', display: 'Remarks' }
  ];

  options = { excel: true, title: 'Installation Completion Items Report', is_grandTotal: false };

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
    private toastr: ToastrService
  ) {
    this.filterForm = this.fb.group({
      startDate: [this.apiService.getPrevMonth()],
      endDate: [this.apiService.getCurrentDate()],
      status: ['All'],
      customer_id: [null],
      customer_name: [''],
      branch_location: [''],
      item_no: [''],
      installation_request_num: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Installation Completion Items Report';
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

  viewInstallationCompletion(item: any): void {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal'
    };
    const modalRef = this.mService.open(AddInstallCompletionComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item.id;
    modalRef.componentInstance.title = 'View Installation Completion';
    modalRef.componentInstance.menuId = this.menuId;
  }

  viewInstallationRequest(id: any): void {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal'
    };
    const modalRef = this.mService.open(AddInstallReqComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = id;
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
      installation_request_num: f.installation_request_num || null
    };

    this.apiService.post('reports/installation-completion-items-reports', payload).subscribe(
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
      installation_request_num: ''
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList = { records: [] };
  }

  exportToExcel(): void {
    // handled by app-dynamic-datatable's built-in export when options.excel is true
  }

  print(): void {
    window.print();
  }
}
