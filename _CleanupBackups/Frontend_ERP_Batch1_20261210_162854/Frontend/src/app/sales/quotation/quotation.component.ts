import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { AddenquiryComponent } from '../enquiry/addenquiry/addenquiry.component';
import { AuthService } from 'src/app/_services/auth.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ViewquoteComponent } from './viewquote/viewquote.component';
import { TabService } from 'src/app/_services/tab.service';
import { AddquoteComponent } from './addquote/addquote.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';


@Component({
  selector: 'sales-quotation',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './quotation.component.html',
  styleUrl: './quotation.component.scss'
})
export class QuotationComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'quotation_no', display: 'Quotation No' },
    { key: 'quotation_date', display: 'Quotation Date', format: 'dateFormat' },
    { key: 'executive_name', display: 'Executive Name' },
    { key: 'branch_name', display: 'Branch Name' },
    { key: 'customer_code', display: 'Customer Code', format: 'iconView', onclick: (item: any) => this.viewCustomer(item) },
    { key: 'name', display: 'Customer Name' },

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
  //private menuId = 36; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  currentUser: any;
  loggedEmployeeId: any;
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
    private authService: AuthService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private loadingService: LoadingService,
    private masterService: MasterdataService,
    private iconButtonService: IconButtonService,
    private exportChoiceService: ExportChoiceService,
  ) { 
    this.currentUser = this.tabService.getUserDetails();

    if (this.currentUser && this.currentUser.emp_id) {
      this.loggedEmployeeId = this.currentUser.emp_id;
    }
    console.log("Logged Employee ID:", this.loggedEmployeeId);
    
  }

  ngOnInit() {
    this.configureButtons();
    this.authService.checkToken();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getSquoteDataList().subscribe(dataList => {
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
    this.apiService.get('salesquotation')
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
  addNew() {
    // this.router.navigateByUrl('sales/quotation/add');
    this.tabService.changeMenuType("Add " + this.title, AddquoteComponent, 'sales/quotation/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('sales/quotation/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddquoteComponent, 'sales/quotation/edit/' + item.id, item.id, this.menuId)
  }
  viewItem(item: any) {

    this.modalService.viewDocument('Sales Quotation', item.id);
  }
  viewCustomer(item: any) {

    this.modalService.viewDocument('Customer', item.customer_id);
  }
  onFilterChanged(filters: any): void {
     this.filter = { ...filters };

    this.loadingService.show();
    const payload = {
      ...filters,
      employee_id: this.loggedEmployeeId
    };

    this.apiService.post('salesquotation/search', payload)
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
    this.exportChoiceService.showChoice(item, 'sales_quotation', this.tableHeaders, 'Sales Quotation');
  }
}
