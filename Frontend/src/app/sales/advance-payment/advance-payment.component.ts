import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';

import { UserAccessService } from 'src/app/_services/user-access.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';

import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AddAdvancePaymentComponent } from './add-advance-payment/add-advance-payment.component';

@Component({
  selector: 'app-advance-payment',
  templateUrl: './advance-payment.component.html',
  styleUrl: './advance-payment.component.scss'
})
export class AdvancePaymentComponent {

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
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'invoice_no', display: 'Invoice No' },
    { key: 'name', display: 'Name' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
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
 // private menuId = 4170; 
  public userPermissions: any = {};
  public buttonConfig: any = {};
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
      // this.rowBtnConfig.push(
      //   {
      //     name: 'Edit',
      //     class: 'btn-primary',
      //     onclick: (item: any) => this.editItem(item),
      //     disabled: (item: any) => item.status !== 'Open'
      //   })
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
    this.apiService.get('advancepayment')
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
  this.tabService.changeMenuType("Add " + this.title, AddAdvancePaymentComponent, 'sales/advance-payment/add', 0, this.menuId)
  }
  
  editItem(item: any) {
  this.tabService.changeMenuType("Edit " + this.title, AddAdvancePaymentComponent, 'sales/advance-payment/edit/' + item.id, item.id, this.menuId)
  }

  viewItem(item: any) {
    this.modalService.viewDocument('Sales Advance', item.id);
  }

  cancelItem(item: any) {
    // Implementation for cancel item
  }

  onFilterChanged(filters: any): void {
     this.filter = { ...filters };
    this.loadingService.show();
    this.apiService.post('advancepayment/search', filters)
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
    this.iconButtonService.downloadPdf(item, 'sales_advance');
  }
}