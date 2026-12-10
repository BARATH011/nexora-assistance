import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-spare-invoice-delivery-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './spare-invoice-delivery-report.component.html',
  styleUrl: './spare-invoice-delivery-report.component.scss'
})
export class SpareInvoiceDeliveryReportComponent implements OnInit {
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
  deliveryStatusList = ['Open', 'Dispatched', 'Delivered', 'Closed', 'Cancelled'];

  tableHeaders = [
    { key: 'invoice_no', display: 'Invoice No' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'branch_location', display: 'Branch' },
    { key: 'status', display: 'Status' },
    { key: 'service_call_no', display: 'Service Call No' },
    { key: 'total', display: 'Total', format: 'numberFormat' },
    { key: 'delivery_no', display: 'Delivery No' },
    { key: 'delivery_date', display: 'Delivery Date', format: 'dateFormat' },
    { key: 'delivery_status', display: 'Delivery Status' }
  ];

  options = { excel: true, title: 'Spare Invoice / Delivery Report', is_grandTotal: true };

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
      delivery_status: ['All']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Spare Invoice / Delivery Report';
  }

  applyFilters(filterForm: FormGroup): void {
    this.loadingService.show();
    this.apiService.post('reports/spare-invoice-delivery-reports', filterForm.value).subscribe(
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
      delivery_status: 'All'
    });
    this.enableFlg = 0;
    this.dataList = [];
  }
}
