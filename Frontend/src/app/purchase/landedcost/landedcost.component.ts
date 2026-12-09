

import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';

import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AddLandedcostComponent } from './add-landedcost/add-landedcost.component';

//import { AddapinvoiceComponent } from './addapinvoice/addapinvoice.component';

@Component({
  selector: 'app-landedcost',
  // standalone: true,
  // imports: [],
  templateUrl: './landedcost.component.html',
  styleUrl: './landedcost.component.scss'
})
export class LandedcostComponent {

  // ─── Table Headers ────────────────────────────────────────────────────
  tableHeaders = [
    { key: 'vendor_name',   display: 'Vendor' },
    { key: 'landcost_no',     display: 'LandCost No' },
    { key: 'vendor_name',    display: 'Vendor' },
    { key: 'posting_date',   display: 'Posting Date', format: 'dateFormat' },
    { key: 'due_date',       display: 'Due Date',     format: 'dateFormat' },
    { key: 'series',         display: 'Series' },
    { key: 'reference',      display: 'Reference' },
    { key: 'total',          display: 'Total' },
    { key: 'status',         display: 'Status' },
  ];

  rowBtnConfig: any[] = [];
  dataList: any[]     = [];
  modalRef: any;

  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };

  public userPermissions: any = {};
  public buttonConfig: any    = {};

  // ─── Inputs ───────────────────────────────────────────────────────────
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId')  tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title')  title!: string;
  @Input('menuId') menuId!: number;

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
    public tabService: TabService,
    private masterService: MasterdataService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
  ) {}

  // ─── Lifecycle ───────────────────────────────────────────────────────

  ngOnInit(): void {
    this.configureButtons();
    const startDate = this.apiService.getPrevMonth();
    const endDate   = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate   = endDate;
    this.onFilterChanged(this.filter);

    this.masterService.getLandCostDataList().subscribe((dataList: any) => {
      this.dataList = dataList;
    });
  }

  // ─── Button Config ───────────────────────────────────────────────────

  configureButtons(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;

    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew()
      };
    }

    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item),
        disabled: (item: any) => item.status !== 'Open'
      });
    }

    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push({
        name: 'View',
        class: 'btn-primary',
        onclick: (item: any) => this.viewItem(item)
      });
      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item)
      });
    }
  }

  // ─── Actions ─────────────────────────────────────────────────────────

  addNew(): void {
    this.tabService.changeMenuType(
      'Add ' + this.title,
      AddLandedcostComponent,
      'purchase/landedcost/add',
      0,
      this.menuId
    );
  }

  editItem(item: any): void {
    this.tabService.changeMenuType(
      'Edit ' + this.title,
      AddLandedcostComponent,
      'purchase/landedcost/edit/' + item.id,
      item.id,
      this.menuId
    );
  }

  viewItem(item: any): void {
    this.modalService.viewDocument('AP Invoice', item.id);
  }

  downloadItem(item: any): void {
    this.iconButtonService.downloadPdf(item, 'ap_invoice');
  }

  deleteItem(item: any): void {
    this.apiService.get('landedcost/delete/' + item.id).subscribe({
      next: (data: any) => {
        this.toastr.success(data.message, 'Success');
        this.dataList = [...data.data];
      },
      error: (error: any) => {
        console.error('Error deleting AP Invoice:', error);
        this.toastr.error('Error deleting record.', 'Error');
      }
    });
  }

  // ─── Filter ───────────────────────────────────────────────────────────

  onFilterChanged(filters: any): void {
    this.loadingService.show();
    this.apiService.post('landedcost/search', filters).subscribe({
      next: (data: any) => {
        this.dataList = data.data;
      },
      error: (error: any) => {
        console.error('Error fetching AP Invoices:', error);
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }
}







