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
import { AddAmcComponent } from 'src/app/service/amc/add-amc/add-amc.component';
import { Subscription, merge } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-amc-installment-wise-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './amc-installment-wise-report.component.html',
  styleUrl: './amc-installment-wise-report.component.scss'
})
export class AmcInstallmentWiseReportComponent implements OnInit, OnDestroy {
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

  paymentStatusList = ['Pending', 'Partial', 'Paid'];

  tableHeaders = [
    {
      key: 'amc_no', display: 'AMC No', format: 'iconView',
      onclick: (item: any) => this.viewAmc(item)
    },
    { key: 'amc_date', display: 'AMC Date', format: 'dateFormat' },
    {
      key: 'customer_name', display: 'Customer', format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.customer_name,
      onclick: (item: any) => { if (item.customer_id) this.modalService.viewDocument('Customer', item.customer_id); }
    },
    { key: 'branch_location', display: 'Branch' },
    { key: 'amc_status', display: 'AMC Status' },
    { key: 's_no', display: 'Installment No', format: 'numberFormat' },
    { key: 'installment_date', display: 'Installment Date', format: 'dateFormat' },
    { key: 'amount_to_be_paid', display: 'Amount To Be Paid', format: 'numberFormat' },
    { key: 'amount_paid', display: 'Amount Paid', format: 'numberFormat' },
    { key: 'balance_amount', display: 'Balance Amount', format: 'numberFormat' },
    { key: 'payment_status', display: 'Payment Status' },
    { key: 'payment_date', display: 'Payment Date', format: 'dateFormat' },
    { key: 'incoming_payment_no', display: 'Incoming Payment No' }
  ];

  options = { excel: true, title: 'AMC Installment Wise Report', is_grandTotal: false };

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
      startDate: [''],
      endDate: [''],
      payment_status: ['All'],
      customer_id: [null],
      customer_name: [''],
      branch_location: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'AMC Installment Wise Report';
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

  viewAmc(item: any): void {
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'amc-modal'
    };
    const modalRef = this.mService.open(AddAmcComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item.id;
    modalRef.componentInstance.title = 'View AMC';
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
      payment_status: f.payment_status || 'All',
      customer_id: f.customer_id || null,
      branch_location: f.branch_location || null
    };

    this.apiService.post('reports/service-amc-installment-reports', payload).subscribe(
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
      startDate: '',
      endDate: '',
      payment_status: 'All',
      customer_id: null,
      customer_name: '',
      branch_location: ''
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList = { records: [] };
  }

  print(): void {
    window.print();
  }
}
