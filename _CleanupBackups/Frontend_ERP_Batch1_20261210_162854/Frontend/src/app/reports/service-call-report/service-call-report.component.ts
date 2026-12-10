import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-service-call-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './service-call-report.component.html',
  styleUrl: './service-call-report.component.scss'
})
export class ServiceCallReportComponent implements OnInit {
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

  callStatusList = ['Open', 'Assigned', 'In Progress', 'Completed', 'Closed', 'Cancelled'];
  priorityList = ['Low', 'Medium', 'High', 'Critical'];

  tableHeaders = [
    { key: 'service_call_num', display: 'Service Call No' },
    { key: 'service_call_date', display: 'Service Call Date', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'branch_location', display: 'Branch' },
    { key: 'call_type', display: 'Call Type' },
    { key: 'priority', display: 'Priority' },
    { key: 'call_status', display: 'Status' },
    { key: 'assigned_engineer_name', display: 'Assigned Engineer' },
    { key: 'contract_num', display: 'Contract No' },
    { key: 'invoice_no', display: 'Invoice No' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' }
  ];

  options = { excel: true, title: 'Service Call Report', is_grandTotal: false };

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
  ) {
    this.filterForm = this.fb.group({
      startDate: [this.apiService.getPrevMonth()],
      endDate: [this.apiService.getCurrentDate()],
      call_status: ['All'],
      call_type: [''],
      priority: ['All'],
      customer_name: [''],
      branch_location: [''],
      assigned_engineer_name: ['']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions?.title || 'Service Call Report';
  }

  applyFilters(filterForm: FormGroup): void {
    this.loadingService.show();
    this.apiService.post('reports/service-call-reports', filterForm.value).subscribe(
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
      call_status: 'All',
      call_type: '',
      priority: 'All',
      customer_name: '',
      branch_location: '',
      assigned_engineer_name: ''
    });
    this.enableFlg = 0;
    this.dataList = [];
  }
}
