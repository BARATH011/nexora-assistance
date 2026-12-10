import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { VieworderComponent } from './vieworder/vieworder.component';
import { AddorderComponent } from './addorder/addorder.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';

@Component({
  selector: 'sales-orders',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss'
})
export class OrdersComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // }
  ];
// If you want more detailed columns
tableHeaders = [
  { key: 'order_no', display: 'Order No' },
  

    { key: 'owner_name', display: 'Creator' },
    {
      key: 'name',
      display: 'Customer Name',
      format: 'codeIconName',
      getCode: (item: any) => item.customer_code,
      getName: (item: any) => item.name,
      onclick: (item: any) => this.viewCustomerHistory(item),
    },
 { key: 'customer_order_no', display: 'Customer Order No' },
  { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    { 
    key: 'valid_until', 
    display: 'Delivery Date', 
    format: 'dateFormat',
    tooltip: 'Delivery date'
  },
  { 
    key: 'due_date', 
    display: 'Due Date', 
    format: 'dateFormat',
    tooltip: 'Payment due date'
  },
  // { key: 'total', display: 'Order Total', format: 'currencyFormat' },
  { 
    key: 'sales_employee_name', 
    display: 'Sales Employee',
    tooltip: (row: any) => `Code: ${row.sales_employee_code || 'N/A'}` 
  },
  { 
    key: 'branch_name', 
    display: 'Branch',
    tooltip: (row: any) => `Code: ${row.branch_code || 'N/A'}`
  },
  { key: 'company_name', display: 'Company' },
  { 
    key: 'upload_status', 
    display: 'Document Upload Status',
    cellClass: (row: any) => {
      if (row.upload_status === 'No document Required') {
        return 'status-no-document';
      }
      if (row.upload_status === 'Documents upload pending') {
        return 'status-pending';
      }
      return 'status-uploaded';
    }
  },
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
  //private menuId = 37; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  currentUser: any;
  loggedEmployeeId: any;
  //title: any;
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
    private loadingService: LoadingService,
    private masterService: MasterdataService,
    private iconButtonService: IconButtonService,
    private exportChoiceService: ExportChoiceService,
    private bpViewHandoff: BpViewHandoffService,
  ) { 
     this.currentUser = this.tabService.getUserDetails();

    if (this.currentUser && this.currentUser.emp_id) {
      this.loggedEmployeeId = this.currentUser.emp_id;
    }
    console.log("Logged Employee ID:", this.loggedEmployeeId);
    
  }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getSorderDataList().subscribe(dataList => {
      // this.dataList = dataList;
    this.onFilterChanged(this.filter);

    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }
    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push(
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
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


  getAll() {
    this.loadingService.show();
    this.apiService.get('salesorder')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }

  getUploadStatusClass(status: string): string {
  if (status === 'Documents upload pending') {
    return 'bg-danger-light text-danger'; 
  }
  
  return 'bg-success-light text-success'; 
}

  addNew() {
    //this.router.navigateByUrl('sales/orders/add');
    this.tabService.changeMenuType("Add " + this.title, AddorderComponent, 'sales/orders/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('sales/orders/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddorderComponent, 'sales/orders/edit/' + item.id, item.id, this.menuId)
  }

  viewItem(item: any) {

    this.modalService.viewDocument('Sales Orders', item.id);
  }

  onFilterChanged(filters: any): void {
     this.filter = { ...filters };

    //alert(1);
    this.loadingService.show();
      const payload = {
      ...filters,
      employee_id: this.loggedEmployeeId
    };
    this.apiService.post('salesorder/search', payload)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }
  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'sales_order', this.tableHeaders, 'Sales Order');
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

}
