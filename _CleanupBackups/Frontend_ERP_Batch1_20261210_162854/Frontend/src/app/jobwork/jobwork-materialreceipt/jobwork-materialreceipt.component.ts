import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { ViewJobworkMaterialreceiptComponent } from './view-jobwork-materialreceipt/view-jobwork-materialreceipt.component';
import { AddJobworkMaterialreceiptComponent } from './add-jobwork-materialreceipt/add-jobwork-materialreceipt.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-jobwork-materialreceipt',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './jobwork-materialreceipt.component.html',
  styleUrl: './jobwork-materialreceipt.component.scss'
})
export class JobworkMaterialreceiptComponent {
  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },
    // {
    //   name: 'Cancel',
    //   class: 'btn-warning',
    //   onclick: (item: any) => this.cancelItem(item)
    // },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteItem(item)
    // }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'company_name', display: 'Company No' },
    { key: 'material_receiptno', display: 'Receipt No' },
    { key: 'job_workorder.job_work_order_no', display: 'JobWork No' },
    // {key:'name', display:'Name' },
    { key: 'receipt_date', display: 'Receipt Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
  ];

  loading = false;
  returnUrl: string | undefined;
  dataList: any[] = [];
  modalRef: any;
  filteredData: any[] = [];

  statusList = [
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'Closed', label: 'Closed' }
  ];
  totalPages: any;
  totalRecords: any;
  currentPage: any;

  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 2
  };
  current_date: any;
  //private menuId = 3181; // The ID for this menu for SELVI DB
  //private menuId = 4178; // The ID for this menu for BALA DB
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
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
    private tabService: TabService,
     private masterService: MasterdataService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
     this.masterService.getJWMRDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }
    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push(
        {
        name: 'View',
        class: 'btn-primary',
        onclick: (item: any) => this.viewItem(item),
      })

    }
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('jobworkmaterialreceipt')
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
    //this.router.navigateByUrl('customer/receipt/add');
    this.tabService.changeMenuType("Add " + this.title, AddJobworkMaterialreceiptComponent, 'jobwork/jobwork-materialreceipt/add', 0, this.menuId)
  }
  editItem(item: any) {
    //alert('Item ID: ' + item.id); // ✅ Show the ID in an alert box
    //this.router.navigateByUrl('material/receipt/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddJobworkMaterialreceiptComponent, 'jobwork/jobwork-materialreceipt/edit/' + item.id, item.id, this.menuId)
  }
  viewItem(item: any) {
     this.modalService.viewDocument('Job Work Material Receipt', item.id);
    // const modalOptions = {
    //   // backdrop: 'static',
    //   keyboard: false,
    //   size: 'lg'
    // };
    // const modalRef = this.mService.open(ViewJobworkMaterialreceiptComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.document_id = item.id;
  }

  cancelItem(item: any) {

  }
  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('jobworkmaterialreceipt/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Customer Receipt successfully deleted:', data);
          this.dataList = data.data;
          // Remove the item from the array
          // this.dataList.splice(index, 1);
          // Ensure change detection picks up the change
          this.dataList = [...this.dataList];
        },
        error => {
          // Handle error scenario
          console.error('Error deleting item:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.loading = true;
    this.loadingService.show();

    this.apiService.post('jobworkmaterialreceipt/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering customer receipts:', error);
        }
      );
  }
}
