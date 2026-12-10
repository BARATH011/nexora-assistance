import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewcreditComponent } from './viewcredit/viewcredit.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AlertService } from 'src/app/_services/alert.service';
import { AddcreditComponent } from './addcredit/addcredit.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';

@Component({
  selector: 'sales-creditmemo',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './creditmemo.component.html',
  styleUrl: './creditmemo.component.scss'
})
export class CreditmemoComponent {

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
    { key: 'credit_no', display: 'Credit No' },
    { key: 'name', display: 'Name' },
    { key: 'credit_date', display: 'Credit Date', format: 'dateFormat' },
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
  //private menuId = 41; // The ID for this menu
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
        private masterService: MasterdataService,

    private loadingService: LoadingService,
        private iconButtonService: IconButtonService,
    private exportChoiceService: ExportChoiceService,

  ) { }

  ngOnInit() {
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);
 this.masterService.getScreditDataList().subscribe(dataList => {
      // this.dataList = dataList;
    this.onFilterChanged(this.filter);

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
    this.apiService.get('salescredit')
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
    // this.router.navigateByUrl('sales/credit/add');
    this.tabService.changeMenuType("Add " + this.title, AddcreditComponent, 'sales/credit/add', 0, this.menuId)
  }
  editItem(item: any) {
    // this.router.navigateByUrl('sales/credit/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddcreditComponent, 'sales/credit/edit/' + item.id, item.id, this.menuId)
  }

  viewItem(item: any) {
    this.modalService.viewDocument('Sales Credit Memo', item.id );
  }

    downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'sales_credit', this.tableHeaders, 'Sales Credit Memo');
  }

  cancelItem(item: any) {

  }

  onFilterChanged(filters: any): void {
     this.filter = { ...filters };
    this.loadingService.show();
    this.apiService.post('salescredit/search', filters)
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

