import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddenquiryComponent } from './addenquiry/addenquiry.component';
import { ViewenquiryComponent } from './viewenquiry/viewenquiry.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';

@Component({
  selector: 'purchase-enquiry',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './enquiry.component.html',
  styleUrl: './enquiry.component.scss'
})
export class EnquiryComponent {


  rowBtnConfig = [];
  tableHeaders = [

    { key: 'company_name', display: 'Company' },
    { key: 'enquiry_no', display: 'Enquiry No' },
    { key: 'type', display: 'Type' },
    { key: 'locations.name', display: 'Location' },
    { key: 'enquiry_date', display: 'Document Date', format: 'dateFormat' },
    // { key: 'mrs_no', display: 'MRS Ref' },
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
  //private menuId = 43; // The ID for this menu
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
    private iconButtonService: IconButtonService,
    private masterService: MasterdataService,
    private exportChoiceService: ExportChoiceService,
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
    this.masterService.getPenquiryDataList().subscribe(dataList => {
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
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push({
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item),
        disabled: (item: any) => item.status !== 'Open'
      });
      // delete: {
      //   name: 'Delete',
      //   onclickevent: (row) => this.deleteRow(row),
      //   visible: this.userPermissions?.canDelete || false
      // }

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


  addNew() {
    //this.router.navigateByUrl('purchase/enquiry/add');
    this.tabService.changeMenuType("Add " + this.title, AddenquiryComponent, 'purchase/enquiry/add', 0, this.menuId)

  }
  editItem(item: any) {
    //this.router.navigateByUrl('purchase/enquiry/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddenquiryComponent, 'purchase/enquiry/edit/' + item.id, item.id,  this.menuId)

  }

  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Enquiry', item.id);
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('purchaseenquiry')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching purchase enquiries:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.loading = true;
    this.loadingService.show();

    this.apiService.post('purchaseenquiry/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering purchase enquiries:', error);
        }
      );
  }

  deleteItem(item: any): void {
    let res = confirm("Are you sure? \nYou want to delete this record?");
    if (!res) return;

    this.loading = true;
    this.loadingService.show();

    let item_id = item.id;
    this.apiService.get('purchaseenquiry/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          console.log('Purchase enquiry successfully deleted:', data);
          this.dataList = data.data;
          this.dataList = [...this.dataList];
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error deleting item:', error);
        }
      );
  }

  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'purchase_enquiry', this.tableHeaders, 'Purchase Enquiry');
  }
}
