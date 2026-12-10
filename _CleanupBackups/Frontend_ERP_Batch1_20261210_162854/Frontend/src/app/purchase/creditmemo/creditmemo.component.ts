import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ViewcreditComponent } from './viewcredit/viewcredit.component';
import { TabService } from 'src/app/_services/tab.service';
import { AddcreditComponent } from './addcredit/addcredit.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';



@Component({
  selector: 'purchase-creditmemo',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './creditmemo.component.html',
  styleUrl: './creditmemo.component.scss'
})
export class CreditmemoComponent {


  rowBtnConfig = [];
  tableHeaders = [
    { key: 'company_name', display: 'Company' },
    { key: 'credit_no', display: 'Credit Memo No' },
    { key: 'name', display: 'Name' },
    { key: 'credit_date', display: 'Credit Memo Date', format: 'dateFormat' },
    { key: 'narration', display: 'Comments' },
    { key: 'status', display: 'Status' },
  ];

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
  //private menuId = 49; // The ID for this menu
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
    public tabService: TabService,
    private masterService: MasterdataService,
    private loadingService: LoadingService,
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

    this.masterService.getPcreditDataList().subscribe(dataList => {
      this.dataList = dataList;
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
    if (this.userPermissions?.is_edit && this.userPermissions?.user_id === 1) {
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
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('purchasecredit')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching purchase credits:', error);
        }
      );
  }
  addNew() {
    //this.router.navigateByUrl('purchase/creditmemo/add');
    this.tabService.changeMenuType("Add " + this.title, AddcreditComponent, 'purchase/creditmemo/add', 0, this.menuId)

  }
  editItem(item: any) {
    //this.router.navigateByUrl('purchase/creditmemo/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddcreditComponent, 'purchase/creditmemo/edit/' + item.id, item.id, this.menuId)

  }

  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Credit Memo', item.id);
  }

  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'purchase_credit', this.tableHeaders, 'Purchase Credit Memo');
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchasecredit/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase enquiry successfully deleted:', data);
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

    this.apiService.post('purchasecredit/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering purchase credits:', error);
        }
      );
  }

}

