


import { ChangeDetectorRef, Component, Input, NgZone, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddJobOrderComponent } from './add-job-order/add-job-order.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { DownloadPdfFilesComponent } from '../../purchase/download-pdf-files/download-pdf-files.component';

@Component({
  selector: 'app-job-order',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './job-order.component.html',
  styleUrls: ['./job-order.component.scss']
})
export class JobOrderComponent implements OnInit {

  buttonConfig: any = {};
  rowBtnConfig: any[] = [];
  tableHeaders = [
    { key: 'job_order_no', display: 'Job Order No' },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    { key: 'priority', display: 'Priority' },
    { key: 'status', display: 'Status' }
  ];

  dataList: any[] = [];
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
    title: 'Job Orders',
    is_grandTotal: false,
    buttonAlign: 'right',
  };

  @Input() state: any;
  @Input() itemId!: number;
  @Input() tabId!: number;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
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
    private tabService: TabService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService
  ) { }

  ngOnInit(): void {
    this.configureButtons();
    this.filter.startDate = this.apiService.getPrevMonth();
    this.filter.endDate = this.apiService.getCurrentDate();
    this.onFilterChanged(this.filter);
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title || 'Job Orders';

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add Job Order',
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

    // if (this.userPermissions?.is_view) {
    //   this.rowBtnConfig.push({
    //     name: 'View',
    //     class: 'btn-info',
    //     onclick: (item: any) => this.viewItem(item)
    //   });
    // }

    if (this.userPermissions?.is_delete) {
      this.rowBtnConfig.push({
        name: 'Cancel',
        class: 'btn-danger',
        onclick: (item: any) => this.cancelItem(item),
        disabled: (item: any) => (item.status === 'Cancelled' || item.status === 'Completed')
      });
    }
  }

  addNew() {
    this.tabService.changeMenuType(
      "Add " + this.title,
      AddJobOrderComponent,
      'job-order/add',
      0,
      this.menuId
    );
  }
  editItem(item: any) {
    //this.router.navigateByUrl('productions/wo/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddJobOrderComponent, 'sub-contract/job-order/edit/' + item.id, item.id, this.menuId)
  }
  // editItem(item: any): void {
  //   this.tabService.changeMenuType(
  //     "Edit " + this.title,
  //     AddJobOrderComponent,
  //     'sub-contract/job-order/edit/' + item.id,
  //     item.id,
  //     this.menuId
  //   );
  // }

  // viewItem(item: any): void {
  //   this.modalService.viewDocument('Job Order', item.id);
  //   // Alternative: Open in tab
  //   // this.tabService.changeMenuType(
  //   //   "View " + this.title,
  //   //   ViewJobOrderComponent,
  //   //   'job-order/view/' + item.id,
  //   //   item.id
  //   // );
  // }

  downloadItem(item: any): void {
    this.iconButtonService.downloadPdf(item, 'job_orders');
  }

  cancelItem(item: any): void {
    if (confirm('Are you sure you want to cancel this job order?')) {
      this.loadingService.show();
      this.apiService.post('joborder/cancel', { id: item.id }).subscribe({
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
    modalRef.componentInstance.documentType = 'job_orders';

    modalRef.componentInstance.selectedFile.subscribe((file: any) => {
      modalRef.close();
    });
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('joborder/search', filters).subscribe({
      next: (data: any) => {
        this.dataList = data.data || [];
        this.filteredData = [...this.dataList];
      },
      error: (error) => {
        this.toastr.error('Failed to load job orders.', 'Error');
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }
}
