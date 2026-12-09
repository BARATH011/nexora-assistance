import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-spare-request-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './spare-request-report.component.html',
  styleUrl: './spare-request-report.component.scss'
})
export class SpareRequestReportComponent implements OnInit {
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

  statusList = ['Draft', 'Open', 'Approved', 'Closed', 'Cancelled'];

  tableHeaders = [
    { key: 'spare_request_no', display: 'Spare Request No' },
    { key: 'spare_request_date', display: 'Request Date', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'branch_location', display: 'Branch' },
    { key: 'status', display: 'Status' },
    { key: 'service_call_no', display: 'Service Call No' },
    { key: 'job_card_no', display: 'Job Card No' },
    { key: 'request_type', display: 'Request Type' },
    { key: 'request_priority', display: 'Priority' }
  ];

  options = { excel: true, title: 'Spare Request Report', is_grandTotal: false };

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
      service_call_no: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Spare Request Report';
  }

  applyFilters(filterForm: FormGroup): void {
    this.loadingService.show();
    this.apiService.post('reports/spare-request-reports', filterForm.value).subscribe(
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
      service_call_no: ''
    });
    this.enableFlg = 0;
    this.dataList = [];
  }
}
