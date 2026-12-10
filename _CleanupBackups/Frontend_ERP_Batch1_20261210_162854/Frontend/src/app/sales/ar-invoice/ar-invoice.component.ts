import { ChangeDetectorRef, Component, NgZone, Input, ViewChild, TemplateRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewinvoiceComponent } from './viewinvoice/viewinvoice.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddinvoiceComponent } from './addinvoice/addinvoice.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UsersService } from 'src/app/_services/users.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
@Component({
  selector: 'sales-invoice',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './ar-invoice.component.html',
  styleUrl: './ar-invoice.component.scss'
})
export class ArInvoiceComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
    // {
    //   name: 'View',
    //   class: 'btn-info',
    //   onclick: (item: any) => this.viewItem(item)
    // },
    // {
    //   name: 'Cancel',
    //   class: 'btn-warning',
    //   onclick: (item: any) => this.cancelItem(item)
    // }
  ];
  @ViewChild('editWarningModal') editWarningModal!: TemplateRef<any>;

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'invoice_no', display: 'Invoice No' },
    {
      key: 'name',
      display: 'Name',
      format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.name,
      onclick: (item: any) => this.viewCustomerHistory(item),
    },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    { key: 'branch_name', display: 'Branch' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
    { key: 'posting_date', display: 'Posting Date', format: 'dateFormat' },
    { key: 'total', display: 'Total' },
    { key: 'paid_amount', display: 'Paid Amount' },
    { key: 'balance_amount', display: 'Balance Amount' },
    { key: 'status', display: 'Status' },
  ];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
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
  current_date: any;
  //private menuId = 40; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};

  branchshowroom_list: any[] = [];
  employee_list: any[] = [];
  //title: string;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private alertService: AlertService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private masterService: MasterdataService,
    private userService: UsersService,
    private exportChoiceService: ExportChoiceService,
    private bpViewHandoff: BpViewHandoffService,
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    this.getDropdownData();
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getSinvpoiceDataList().subscribe(dataList => {
      // this.dataList = this.mapAdditionalFields(dataList);
      this.onFilterChanged(this.filter);
    });
  }


  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }
    // Configure row actions like Edit and Delete
    const loggedInUserId = this.userService.getLoggedInUserId();
    const allowedEditUserIds = [1, 21];
    if (this.userPermissions?.is_edit && allowedEditUserIds.includes(loggedInUserId)) {
      this.rowBtnConfig.push(
        {
          name: 'Edit',
          class: 'btn-primary',
          // onclick: (item: any) => this.editItem(item),
          onclick: (item: any) => this.confirmEditItem(item),
          disabled: (item: any) => item.status !== 'Open'
        })
    }
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push(
        {
          name: 'View',
          class: 'btn-primary',
          onclick: (item: any) => this.viewItem(item),
        })
      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item),
      })
    }
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          const dataList = data.data;
          this.branchshowroom_list = dataList?.branchshowroom_list || [];
          this.employee_list = dataList?.employee_list || dataList?.sales_emp_list || [];

          const records = Array.isArray(this.dataList) ? this.dataList : this.dataList?.records;
          if (records?.length) {
            this.dataList = this.mapAdditionalFields(this.dataList);
          }
        },
        error => {
          console.error(error);
        }
      );
  }

  getBranchName(branchId: any): string {
    if (!branchId) return '';
    const branch = this.branchshowroom_list?.find(item => item.id == branchId);
    return branch ? branch.name : '';
  }

  getSalesEmployeeName(item: any): string {
    if (item?.buyer?.name) return item.buyer.name;
    const emp = this.employee_list?.find(e => e.id == item?.sales_emp_id);
    return emp ? emp.name : '';
  }

  private mapAdditionalFields(response: any): any {
    if (!response) return response;

    const isArray = Array.isArray(response);
    const records = isArray ? response : response.records;

    if (!Array.isArray(records)) return response;

    const mappedRecords = records.map(item => ({
      ...item,
      branch_name: this.getBranchName(item.branch_showroom_id),
      sales_employee_name: this.getSalesEmployeeName(item),
      customer_display: `${item.customer_code || ''}${item.customer_code ? ' - ' : ''}${item.name || ''}`
    }));

    return isArray ? mappedRecords : { ...response, records: mappedRecords };
  }

  // viewCustomerHistory(item: any): void {
  //   this.tabService.changeMenuType(
  //     'Business Partner - ' + (item.customer_code || item.name),
  //     AddpartnerComponent,   // ← replace with your actual business-partner component
  //     'masters/businesspartner/history/' + item.customer_id,  // ← replace with your actual route
  //     item.customer_id,
  //     this.menuId  // or the business partner menu's own menuId if different
  //   );
  // }

  getAll() {
    this.loadingService.show();
    this.apiService.get('salesinvoice')
      .subscribe(
        data => {
          this.dataList = this.mapAdditionalFields(data.data);
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }
  addNew() {
    //this.router.navigateByUrl('sales/invoice/add');
    this.tabService.changeMenuType("Add " + this.title, AddinvoiceComponent, 'sales/invoice/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('sales/invoice/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddinvoiceComponent, 'sales/invoice/edit/' + item.id, item.id, this.menuId)
  }

  viewItem(item: any) {
    this.modalService.viewDocument('Sales Invoice', item.id);
  }

  viewCustomerHistory(item: any): void {
    if (!item.customer_id) return;

    this.bpViewHandoff.set({
      bp_id: item.customer_id,
      openTab: 'history'
    });

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit',
      item.customer_id,
      18
    );
  }

  cancelItem(item: any) {

  }

  onFilterChanged(filters: any): void {
    this.filter = { ...filters };
    this.loadingService.show();
    this.apiService.post('salesinvoice/search', filters)
      .subscribe(
        data => {
          this.dataList = this.mapAdditionalFields(data.data);
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }

  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'sales_invoice', this.tableHeaders, 'Sales Invoice');
  }

  confirmEditItem(item: any) {
    const modalRef = this.mService.open(this.editWarningModal, {
      centered: true,
      backdrop: 'static',
      size: 'md'
    });

    modalRef.result.then(
      (confirmed) => {
        if (confirmed) {
          this.editItem(item);
        }
      },
      () => {
        // dismissed / cancelled — do nothing
      }
    );
  }
}

