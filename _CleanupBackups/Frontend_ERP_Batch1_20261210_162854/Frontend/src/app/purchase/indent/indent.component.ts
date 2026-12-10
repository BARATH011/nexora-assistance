import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ViewindentComponent } from './viewindent/viewindent.component';
import { TabService } from 'src/app/_services/tab.service';
import { AddindentComponent } from './addindent/addindent.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'purchase-indent',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './indent.component.html',
  styleUrl: './indent.component.scss'
})
export class IndentComponent {


  rowBtnConfig = [];
  tableHeaders = [

    { key: 'company_name', display: 'Company' },
    { key: 'indent_no', display: 'Indent No' },
    { key: 'name', display: 'Supplier Name' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'indent_for', display: 'Indent For' },
    { key: 'purchase_type', display: 'Purchase Type' },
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
 // private menuId = 42; // The ID for this menu
  // menuId!: number;
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
  //userMenuView:string;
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

    private loadingService: LoadingService
  ) {
    
    // this.userMenuView = this.tabService.getUserMenuView();
  }

  ngOnInit() {
     console.log(this.menuId);
    this.configureButtons();
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    //this.getAll();
    this.onFilterChanged(this.filter);

    this.masterService.getPindentDataList().subscribe(dataList => {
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
    //    this.router.navigateByUrl('purchase/indent/add');
    this.tabService.changeMenuType("Add " + this.title, AddindentComponent, 'purchase/indent/add', 0, this.menuId);




  }
  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, AddindentComponent, 'purchase/indent/edit/' + item.id,  item.id, this.menuId);
    // //this.router.navigateByUrl('purchase/indent/edit/' + item.id);


  }

  viewItem(item: any) {

    this.modalService.viewDocument('Purchase Indent', item.id);
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchaseindent/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase indent successfully deleted:', data);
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

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('purchaseindent')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching purchase indents:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.loading = true;
    this.loadingService.show();

    this.apiService.post('purchaseindent/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering purchase indents:', error);
        }
      );
  }

  downloadItem(item: any) {

    this.iconButtonService.downloadPdf(item, 'purchase_indent');
  }

}
