import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-service-invoice-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './service-invoice-report.component.html',
  styleUrl: './service-invoice-report.component.scss'
})
export class ServiceInvoiceReportComponent implements OnInit {
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  public userPermissions: any = {};
  filterForm: FormGroup;
  dataList: any[] = [];
  enableFlg = 0;

  statusList = ['Draft', 'Open', 'Closed', 'Cancelled'];

  tableHeaders = [
    { key: 'service_invoice_no', display: 'Invoice No' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'branch_location', display: 'Branch' },
    { key: 'status', display: 'Status' },
    { key: 'amc_no', display: 'AMC No' },
    { key: 'sales_invoice_no', display: 'Sales Invoice No' },
    { key: 'contract_status', display: 'Contract Status' },
    { key: 'amount', display: 'Amount', format: 'numberFormat' },
    { key: 'tax_amount', display: 'Tax Amount', format: 'numberFormat' },
    { key: 'total', display: 'Total', format: 'numberFormat' }
  ];

  options = { excel: true, title: 'Service Invoice Report', is_grandTotal: true };

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
  ) {
    this.filterForm = this.fb.group({
      startDate: [this.apiService.getPrevMonth()],
      endDate: [this.apiService.getCurrentDate()],
      status: ['All'],
      customer_name: [''],
      branch_location: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Service Invoice Report';
  }

  applyFilters(filterForm: FormGroup): void {
    this.loadingService.show();
    this.apiService.post('reports/service-invoice-reports', filterForm.value).subscribe(
      (data: any) => {
        this.enableFlg = 1;
        this.dataList = data.data || [];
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
    this.enableFlg = 0;
    this.dataList = [];
  }
}
