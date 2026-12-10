import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { ViewtransferComponent } from './viewtransfer/viewtransfer.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddtransferComponent } from './addtransfer/addtransfer.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';

@Component({
  selector: 'app-transfer',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './transfer.component.html',
  styleUrl: './transfer.component.scss'
})
export class TransferComponent {


  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'transfer_no', display: 'Transfer No' },
    { key: 'name', display: 'Description' },
    // { key: 'project_name', display: 'Project' },
    { key: 'transfer_date', display: 'Transfer Date', format: 'dateFormat' },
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
    totalPage: 2
  };

  public userPermissions: any = {};
  public buttonConfig: any = {};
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
    private loadingService: LoadingService,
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
        //   disabled: (item:any) => item.status !='Open'
        // },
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

    this.apiService.get('materialtransfer')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching material transfers:', error);
        }
      );
}

downloadItem(item: any) {


       this.iconButtonService.downloadPdf(item, 'material_transfer');


  }
  addNew() {
    //this.router.navigateByUrl('material/transfer/add');
    this.tabService.changeMenuType("Add " + this.title, AddtransferComponent, 'material/transfer/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('material/transfer/edit/'+item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddtransferComponent, 'material/transfer/edit/' + item.id, item.id, this.menuId)
  }

  viewItem(item: any) {
    this.modalService.viewDocument('Material Transfer', item.id);
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('materialtransfer/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          // Optionally handle successful deletion here
          console.log('Purchase request successfully deleted:', data);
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

    this.apiService.post('materialtransfer/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering material transfers:', error);
        }
      );
}

}
