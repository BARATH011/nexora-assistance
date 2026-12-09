import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { AddenquiryComponent } from '../enquiry/addenquiry/addenquiry.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ViewreturnComponent } from './viewreturn/viewreturn.component';
import { TabService } from 'src/app/_services/tab.service';
import { AddreturnComponent } from './addreturn/addreturn.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';

@Component({
  selector: 'sales-returnrequest',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './returnrequest.component.html',
  styleUrl: './returnrequest.component.scss'
})
export class ReturnrequestComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'return_no', display: 'Return No' },
    { key: 'name', display: 'Name' },
    { key: 'return_date', display: 'Return Date', format: 'dateFormat' },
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
  //private menuId = 39; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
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


  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
    this.masterService.getSreturnDataList().subscribe(dataList => {
      // this.dataList = dataList;
    this.onFilterChanged(this.filter);

    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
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

    }
    this.rowBtnConfig.push({
      name: 'Download',
      class: 'btn-primary',
      onclick: (item: any) => this.downloadItem(item),
    })
  }


  getAll() {
    this.loadingService.show();
    this.apiService.get('salesreturnrequest')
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
    //this.router.navigateByUrl('sales/returnrequest/add');
    this.tabService.changeMenuType("Add " + this.title, AddreturnComponent, 'sales/returnrequest/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('sales/returnrequest/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddreturnComponent, 'sales/returnrequest/edit/' + item.id, item.id, this.menuId)
  }
  viewItem(item: any) {

    this.modalService.viewDocument('Sales Return', item.id);
  }
  downloadItem(item: any) {

    // this.iconButtonService.viewReport(item, '/reports/delivery-order');
    this.iconButtonService.downloadPdf(item, 'sales_return');


  }
  onFilterChanged(filters: any): void {
     this.filter = { ...filters };
    this.loadingService.show();
    this.apiService.post('salesreturnrequest/search', filters)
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


}

