import { ChangeDetectorRef, Component, Input, NgZone, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddJobWorkOrderComponent } from './add-job-work-order/add-job-work-order.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { DownloadPdfFilesComponent } from '../../purchase/download-pdf-files/download-pdf-files.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-job-work-order',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './job-work-order.component.html',
  styleUrls: ['./job-work-order.component.scss']
})
export class JobWorkOrderComponent implements OnInit {

  buttonConfig: any = {};
  rowBtnConfig: any[] = [];
  tableHeaders = [
    { key: 'job_work_order_no', display: 'Job Work Order No' },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' }, 
    { key: 'companyName', display: 'Company' }, 
    { key: 'status', display: 'Status' },
    { key: 'additional_remarks', display: 'Remarks' }
  ];

  dataList: any[] = [];
  //title: string = '';
  loading = false;
  enablePdfDownload: boolean = true;
    filteredData: any[] = [];

  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };

  tableOptions = {
    excel: true,
    title: 'Job Work Order',
    is_grandTotal: false,
    buttonAlign: 'right',
  };

  @Input() state: any;
  @Input() itemId!: number;
  @Input() tabId!: number;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //private menuId = 5181;
  public userPermissions: any = {};

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
      private masterService: MasterdataService,
    private tabService: TabService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService
  ) { }

  ngOnInit(): void {
    this.configureButtons();
    this.filter.startDate = this.apiService.getPrevMonth();
    this.filter.endDate = this.apiService.getCurrentDate();
    this.onFilterChanged(this.filter);

      this.masterService.getJWODataList().subscribe(dataList => {
      this.dataList = dataList;
      // this.filteredData = [...this.dataList];
    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title || 'Job Work Orders';

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add Job Work Order',
        onclickevent: () => this.addNew()
      };
    }

     if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item),
        disabled: (item: any) => (item.status !== 'Open' && item.status !== 'Pending')
      });
    }

    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-info',
        onclick: (item: any) => this.viewItem(item)
      });

      // this.rowBtnConfig.push({
      //   name: 'Download',
      //   class: 'btn-primary',
      //   onclick: (item: any) => this.downloadItem(item)
      // });
    }

   

    // this.rowBtnConfig.push({
    //   name: 'Cancel',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.cancelItem(item),
    //   disabled: (item: any) => (item.status === 'Cancelled' || item.status === 'Completed')
    // });
  }

   getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('job-work-order/list')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.filteredData = this.dataList;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching customer receipts:', error);
        }
      );
  }

  addNew() {
    this.tabService.changeMenuType(
      "Add " + this.title,
      AddJobWorkOrderComponent,
      'jobwork/job-work-order/add',
      0,
      this.menuId
    );
  }

  editItem(item: any): void {
    this.tabService.changeMenuType(
      "Edit " + this.title,
      AddJobWorkOrderComponent,
      'jobwork/job-work-order/edit/' +  item.id,
      item.id,
      this.menuId
    );
  }

  viewItem(item: any): void {
    this.modalService.viewDocument('Job Work Order', item.id);
    // Alternative: Open in tab
    // this.tabService.changeMenuType(
    //   "View " + this.title,
    //   ViewJobWorkOrderComponent,
    //   'job-work-order/view/' + item.id,
    //   item.id
    // );
  }

  downloadItem(item: any): void {
    this.iconButtonService.downloadPdf(item, 'job_work_orders');
  }

  cancelItem(item: any): void {
    if (confirm('Are you sure you want to cancel this job work order?')) {
      this.loadingService.show();
      this.apiService.post('jobworkorder/cancel', { id: item.id }).subscribe({
        next: (response) => {
          this.toastr.success(response.message, 'Success');
          this.onFilterChanged(this.filter);
        },
        error: (error) => {
          this.toastr.error(error.message, 'Error');
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
    }
  }

  onPdfDownload() {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    
    const modalRef = this.mService.open(DownloadPdfFilesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.documentType = 'job_work_orders'; 
    
    modalRef.componentInstance.selectedFile.subscribe((file: any) => {
      modalRef.close();
    });
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('jobworkorder/search', filters).subscribe({
      next: (data: any) => {
        this.dataList = data.data || [];
      },
      error: (error) => {
        this.toastr.error('Failed to load job work orders.', 'Error');
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }
}