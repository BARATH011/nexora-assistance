import { ChangeDetectorRef, Component, Input, NgZone, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddJobWorkDeliveryComponent } from './add-job-work-delivery/add-job-work-delivery.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { DownloadPdfFilesComponent } from '../../purchase/download-pdf-files/download-pdf-files.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-job-work-delivery',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './job-work-delivery.component.html',
  styleUrls: ['./job-work-delivery.component.scss']
})
export class JobWorkDeliveryComponent implements OnInit {

  buttonConfig: any = {};
  rowBtnConfig: any[] = [];
  tableHeaders = [
    { key: 'job_delivery_no', display: 'Delivery No' },
    { key: 'delivery_date', display: 'Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' }
  ];

  dataList: any[] = [];
  // title: string = '';
  loading = false;
  enablePdfDownload: boolean = true;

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
    title: 'Job Work Delivery',
    is_grandTotal: false,
    buttonAlign: 'right',
  };

  @Input() state: any;
  @Input() itemId!: number;
  @Input() tabId!: number;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //private menuId = 5181; // Unique menu ID for Job Work Delivery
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

    this.masterService.getJWdDataList().subscribe(dataList => {
      this.dataList = dataList;
      // this.filteredData = [...this.dataList];
    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title || 'Job Work Delivery';

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add Job Work Delivery',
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

  addNew() {
    this.tabService.changeMenuType(
      "Add " + this.title,
      AddJobWorkDeliveryComponent,
      'jobwork/job-work-delivery/add',
      0,
      this.menuId
    );
  }

  editItem(item: any): void {
    this.tabService.changeMenuType(
      "Edit " + this.title,
      AddJobWorkDeliveryComponent,
      'jobwork/job-work-delivery/edit/' + item.id,
      item.id,
      this.menuId
    );
  }

  viewItem(item: any): void {
    this.modalService.viewDocument('Job Work Delivery', item.id);
  }

  downloadItem(item: any): void {
    this.iconButtonService.downloadPdf(item, 'job_work_deliveries');
  }

  cancelItem(item: any): void {
    if (confirm('Are you sure you want to cancel this job work delivery?')) {
      this.loadingService.show();
      this.apiService.post('jobworkorderdelivery/cancel', { id: item.id }).subscribe({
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
    modalRef.componentInstance.documentType = 'job_work_deliveries';

    modalRef.componentInstance.selectedFile.subscribe((file: any) => {
      modalRef.close();
    });
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('jobworkdelivery/search', filters).subscribe({
      next: (data: any) => {
        this.dataList = data.data || [];
      },
      error: (error) => {
        this.toastr.error('Failed to load job work deliveries.', 'Error');
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }
}