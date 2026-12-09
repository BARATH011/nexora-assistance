import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddreturnComponent } from './addreturn/addreturn.component';
import { ViewreturnComponent } from './viewreturn/viewreturn.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';

@Component({
  selector: 'purchase-return',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './goodsreturn.component.html',
  styleUrl: './goodsreturn.component.scss'
})
export class GoodsreturnComponent {


  rowBtnConfig = [];
  tableHeaders = [
    { key: 'company_name', display: 'Company' },
    { key: 'return_no', display: 'Goods Return No' },
    { key: 'name', display: 'Name' },
    { key: 'return_date', display: 'Return Date', format: 'dateFormat' },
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
  //private menuId = 50; // The ID for this menu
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
    this.masterService.getPreturnDataList().subscribe(dataList => {
      this.dataList = dataList;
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
      this.rowBtnConfig = [
        // {
        //   name: 'Edit',
        //   class: 'btn-primary',
        //   onclick: (item: any) => this.editItem(item),
        //   disabled: (item: any) => item.status !== 'Open'
        // },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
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
    this.apiService.get('purchasereturn')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;
          // console.log('this.dataList:'+JSON.stringify(this.dataList));
        });
  }
  addNew() {
    //this.router.navigateByUrl('purchase/return/add');
    this.tabService.changeMenuType("Add " + this.title, AddreturnComponent, 'purchase/return/add', 0, this.menuId)

  }
  editItem(item: any) {
    //this.router.navigateByUrl('purchase/return/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddreturnComponent, 'purchase/return/edit/' + item.id, item.id, this.menuId)

  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('purchasereturn/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          //console.log('Purchase return successfully deleted:', data);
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

    this.apiService.post('purchasereturn/search', filters)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.dataList = data.data;

        });

  }

  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Return', item.id);
  }

  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'purchase_return', this.tableHeaders, 'Purchase Goods Return');
  }

}
