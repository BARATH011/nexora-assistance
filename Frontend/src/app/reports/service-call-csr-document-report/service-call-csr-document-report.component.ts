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
import { AddServiceCallComponent } from 'src/app/service/service-call/add-service-call/add-service-call.component';
import { Subscription, merge } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-service-call-csr-document-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './service-call-csr-document-report.component.html',
  styleUrl: './service-call-csr-document-report.component.scss'
})
export class ServiceCallCsrDocumentReportComponent implements OnInit, OnDestroy {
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

  callStatusList = ['Open', 'Assigned', 'In Progress', 'Completed', 'Closed', 'Cancelled'];

  tableHeaders = [
    {
      key: 'service_call_num', display: 'CSR No', format: 'iconView',
      onclick: (item: any) => this.viewCsr(item)
    },
    { key: 'service_call_date', display: 'CSR Date', format: 'dateFormat' },
    {
      key: 'customer_name', display: 'Customer', format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.customer_name,
      onclick: (item: any) => { if (item.customer_id) this.modalService.viewDocument('Customer', item.customer_id); }
    },
    { key: 'branch_location', display: 'Branch' },
    { key: 'call_type', display: 'Call Type' },
    { key: 'priority', display: 'Priority' },
    { key: 'call_status', display: 'Status' },
    { key: 'assigned_engineer_name', display: 'Assigned Engineer' },
    { key: 'contract_num', display: 'Contract No' },
    { key: 'total_visit_days', display: 'Total Visit Days', format: 'numberFormat' },
    { key: 'completed_visit_days', display: 'Completed Visit Days', format: 'numberFormat' },
    { key: 'first_planned_date', display: 'First Planned Date', format: 'dateFormat' },
    { key: 'last_actual_visit_date', display: 'Last Actual Visit Date', format: 'dateFormat' }
  ];

  options = { excel: true, title: 'CSR Document Wise Report', is_grandTotal: false };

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
      call_status: ['All'],
      customer_id: [null],
      customer_name: [''],
      branch_location: [''],
      assigned_engineer_name: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'CSR Document Wise Report';
    this.loadDropdownData();
    this.applyFilters(this.filterForm);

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

  viewCsr(item: any): void {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal'
    };
    const modalRef = this.mService.open(AddServiceCallComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item.id;
    modalRef.componentInstance.title = 'View CSR';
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
      call_status: f.call_status || 'All',
      customer_id: f.customer_id || null,
      branch_location: f.branch_location || null,
      assigned_engineer_name: f.assigned_engineer_name || null
    };

    this.apiService.post('reports/service-call-csr-document-reports', payload).subscribe(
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
      call_status: 'All',
      customer_id: null,
      customer_name: '',
      branch_location: '',
      assigned_engineer_name: ''
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList = { records: [] };
  }

  print(): void {
    window.print();
  }
}
