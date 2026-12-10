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
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { AddPmsComponent } from 'src/app/service/pms/add-pms/add-pms.component';
import { Subscription, merge } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { IconButtonService } from 'src/app/_services/icon-button.service';

@Component({
  selector: 'app-service-pms-visit-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './service-pms-visit-report.component.html',
  // styleUrl: './service-pms-visit-report.component.scss'
})
export class ServicePmsVisitReportComponent implements OnInit, OnDestroy {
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

  statusList = ['Open', 'Closed', 'Cancelled'];
  visitStatusList = ['Planned', 'Pending', 'Completed'];
  branch_list: any[] = [];

  tableHeaders = [
    {
      key: 'pms_no', display: 'PMS No', format: 'iconView',
      onclick: (item: any) => this.viewPms(item)
    },
    { key: 'pms_date', display: 'PMS Date', format: 'dateFormat' },
    {
      key: 'customer_name', display: 'Customer', format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.customer_name,
      onclick: (item: any) => { if (item.customer_id) this.modalService.viewDocument('Customer', item.customer_id); }
    },
    { key: 'branch_location', display: 'Branch' },
    { key: 'status', display: 'Status' },
    { key: 'start_date', display: 'Contract Start', format: 'dateFormat' },
    { key: 'end_date', display: 'Contract End', format: 'dateFormat' },
    { key: 'visits_allowed', display: 'Visits Allowed', format: 'numberFormat' },
    { key: 'planned_date', display: 'Visit Planned Date', format: 'dateFormat' },
    { key: 'actual_date', display: 'Visit Actual Date', format: 'dateFormat' },
    { key: 'engineer_name', display: 'Engineer' },
    { key: 'visit_status', display: 'Visit Status' },
    { key: 'remarks', display: 'Remarks' }
  ];

  options = { excel: true, title: 'Service PMS Visit Report', is_grandTotal: false };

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
      startDate: [this.getDefaultStartDate()],
      endDate: [this.getDefaultEndDate()],
      status: ['All'],
      customer_id: [null],
      customer_name: [''],
      branch_location: [''],
      engineer_id: [null],
      engineer_name: [''],
      visit_status: ['All']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Service PMS Visit Report';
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

  // PMS visits are scheduled across the whole contract period (often months
  // ahead), unlike a document date — so the usual "prev month to today"
  // default would hide almost every visit. Default to a year back/forward
  // instead so upcoming and recently-completed visits both show up.
  private getDefaultStartDate(): string {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().slice(0, 10);
  }

  private getDefaultEndDate(): string {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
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

  private loadDropdownData(): void {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (data: any) => {
        const list = data?.data;
        this.branch_list = list?.branchshowroom_list || [];
      },
      error: (err) => console.error('Failed to load dropdown data', err)
    });
  }

  openEngineerModal(): void {
    const opts: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FindempComponent, opts);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'Engineer';

    modalRef.componentInstance.selectedWarehouse.subscribe((emp: any) => {
      if (emp) {
        this.filterForm.patchValue({
          engineer_id: emp.id,
          engineer_name: emp.name
        });
      }
      modalRef.close();
    });
  }

  clearEngineer(): void {
    this.filterForm.patchValue({ engineer_id: null, engineer_name: '' });
  }

  viewPms(item: any): void {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal'
    };
    const modalRef = this.mService.open(AddPmsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item.id;
    modalRef.componentInstance.title = 'View PMS';
    modalRef.componentInstance.menuId = this.menuId;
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
      engineer_id: f.engineer_id || null,
      visit_status: f.visit_status || 'All'
    };

    this.apiService.post('reports/service-pms-visit-reports', payload).subscribe(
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
      startDate: this.getDefaultStartDate(),
      endDate: this.getDefaultEndDate(),
      status: 'All',
      customer_id: null,
      customer_name: '',
      branch_location: '',
      engineer_id: null,
      engineer_name: '',
      visit_status: 'All'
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
    this.iconButtonService.exportToExcel(records, this.title || 'Service PMS Visit Report', this.tableHeaders, 'date', startDate, endDate);
  }

  print(): void {
    window.print();
  }
}
