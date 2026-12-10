

import { ChangeDetectorRef, Component, Input, NgZone, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddJobOrderDcComponent } from './add-job-order-dc/add-job-order-dc.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';

@Component({
  selector: 'app-job-order-dc',
  templateUrl: './job-order-dc.component.html',
  styleUrls: ['./job-order-dc.component.scss']
})
export class JobOrderDcComponent implements OnInit {

  buttonConfig: any = {};
  rowBtnConfig: any[] = [];
  
  tableHeaders = [
    { key: 'dc_no', display: 'DC No' },
    { key: 'dc_date', display: 'Date', format: 'dateFormat' },
    { key: 'job_order_no', display: 'Job Order No' },
    { key: 'vendor_name', display: 'Vendor' },
    { key: 'status', display: 'Status' },
    { key: 'remarks', display: 'Remarks' }
  ];

  dataList: any[] = [];
  loading = false;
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
    // this.title = this.userPermissions.title || 'Job Order DC';

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add Job Order DC',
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
      AddJobOrderDcComponent,
      'job-order-dc/add',
      0,
      this.menuId
    );
  }

  editItem(item: any): void {
    this.tabService.changeMenuType(
      "Edit " + this.title,
      AddJobOrderDcComponent,
      'sub-contract/job-order-dc/edit/' + item.id,
      item.id,
      this.menuId
    );
  }

  viewItem(item: any): void {
    this.modalService.viewDocument('Job Order DC', item.id);
    // Alternative: Open in tab
    // this.tabService.changeMenuType(
    //   "View " + this.title,
    //   ViewJobOrderDcComponent,
    //   'job-order-dc/view/' + item.id,
    //   item.id
    // );
  }

  cancelItem(item: any): void {
    if (confirm('Are you sure you want to cancel this job order DC?')) {
      this.loadingService.show();
      this.apiService.post('joborderdc/cancel', { id: item.id }).subscribe({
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

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('joborderdc/search', filters).subscribe({
      next: (data: any) => {
        this.dataList = data.data || [];
        this.filteredData = [...this.dataList];
      },
      error: (error) => {
        this.toastr.error('Failed to load job order DCs.', 'Error');
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }
}
