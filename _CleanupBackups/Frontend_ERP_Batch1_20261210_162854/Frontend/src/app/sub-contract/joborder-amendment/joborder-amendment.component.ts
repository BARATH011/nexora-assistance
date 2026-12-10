
import { ChangeDetectorRef, Component, Input, NgZone, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddJobOrderAmendmentComponent } from './add-job-order-amendment/add-job-order-amendment.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { DownloadPdfFilesComponent } from '../../purchase/download-pdf-files/download-pdf-files.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-joborder-amendment',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './joborder-amendment.component.html',
  styleUrls: ['./joborder-amendment.component.scss']
})
export class JoborderAmendmentComponent implements OnInit {

  buttonConfig: any = {};
  rowBtnConfig: any[] = [];
  tableHeaders = [
    { key: 'job_order_no', display: 'Job Order No' },
    { key: 'amendment_no', display: 'Amendment No' },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    { key: 'vendor_name', display: 'Vendor' },
    { key: 'status', display: 'Status' },
    { key: 'remarks', display: 'Remarks' }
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
    title: 'Job Order Amendments',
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
    this.title = this.userPermissions.title || 'Job Order Amendments';

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add Amendment',
        onclickevent: () => this.addNew()
      };
    }

    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-warning',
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

      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item)
      });
    }
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('joborderamendment/list')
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
          console.error('Error fetching job order amendments:', error);
        }
      );
  }

  addNew() {
    this.tabService.changeMenuType(
      "Add " + this.title,
      AddJobOrderAmendmentComponent,
      'joborder-amendment/add',
      0,
      this.menuId
    );
  }

  editItem(item: any): void {
    this.tabService.changeMenuType(
      "Edit " + this.title,
      AddJobOrderAmendmentComponent,
      'sub-contract/joborder-amendment/edit/' + item.id,
      item.id,
      this.menuId
    );
  }

  viewItem(item: any): void {
    this.modalService.viewDocument('Job Order Amendment', item.id);
  }

  downloadItem(item: any): void {
    this.iconButtonService.downloadPdf(item, 'job_order_amendments');
  }

  onPdfDownload() {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    
    const modalRef = this.mService.open(DownloadPdfFilesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.documentType = 'job_order_amendments'; 
    
    modalRef.componentInstance.selectedFile.subscribe((file: any) => {
      modalRef.close();
    });
  }

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('joborderamendment/search', filters).subscribe({
      next: (data: any) => {
        this.dataList = data.data || [];
      },
      error: (error) => {
        this.toastr.error('Failed to load job order amendments.', 'Error');
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }
}
