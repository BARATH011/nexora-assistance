import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddAmcComponent } from 'src/app/service/amc/add-amc/add-amc.component';

@Component({
  selector: 'app-service-amc-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './service-amc-report.component.html',
  styleUrl: './service-amc-report.component.scss'
})
export class ServiceAmcReportComponent implements OnInit {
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

  statusList = ['Open', 'Closed', 'Cancelled'];

  tableHeaders = [
    {
      key: 'amc_no', display: 'AMC No', format: 'view',
      onclick: (item: any) => this.viewAmc(item)
    },
    { key: 'amc_date', display: 'AMC Date', format: 'dateFormat' },
    {
      key: 'customer_name', display: 'Customer', format: 'view',
      condition: (item: any) => item.customer_code ? `${item.customer_code} - ${item.customer_name || ''}` : (item.customer_name || ''),
      onclick: (item: any) => { if (item.customer_id) this.modalService.viewDocument('Customer', item.customer_id); }
    },
    { key: 'branch_location', display: 'Branch' },
    { key: 'start_date', display: 'Start Date', format: 'dateFormat' },
    { key: 'end_date', display: 'End Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'no_of_visits', display: 'Visits Done', format: 'numberFormat' },
    { key: 'visits_allowed', display: 'Visits Allowed', format: 'numberFormat' },
    { key: 'total_contract_amount', display: 'Contract Amount', format: 'numberFormat' },
    { key: 'invoice_no', display: 'Invoice No' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
    { key: 'renewal_due', display: 'Renewal Due' }
  ];

  options = { excel: true, title: 'AMC Report', is_grandTotal: false };

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private modalService: ModalService,
    private mService: NgbModal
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
    this.title = this.userPermissions?.title || 'AMC Report';
  }

  applyFilters(filterForm: FormGroup): void {
    this.loadingService.show();
    this.apiService.post('reports/service-amc-reports', filterForm.value).subscribe(
      (data: any) => {
        this.enableFlg = 1;
        this.dataList = (data.data || []).map((row: any) => ({
          ...row,
          renewal_due: row.renewal_due ? 'Yes' : 'No'
        }));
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
}
