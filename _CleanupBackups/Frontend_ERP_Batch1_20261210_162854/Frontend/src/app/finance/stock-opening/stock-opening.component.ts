import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { format } from 'date-fns';
import { AddStockOpeningComponent } from './add-stock-opening/add-stock-opening.component';
import { ViewStockOpeningComponent } from './view-stock-opening/view-stock-opening.component';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';


@Component({
  selector: 'app-stock-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './stock-opening.component.html',
  styleUrls: ['./stock-opening.component.scss']
})
export class StockOpeningComponent {

  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-info',
      onclick: (item: any) => this.viewItem(item)
    },
    {
      name: 'Download',
      class: 'btn-primary',
      onclick: (item: any) => this.downloadItem(item)
    }
  ];

  tableHeaders = [

    { key: 'document_no', display: 'Document No' },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'posting_date', display: 'Posting Date', format: 'dateFormat' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'remarks', display: 'Remarks' },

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

  public userPermissions: any = {};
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
    private exportChoiceService: ExportChoiceService,
  ) { }

  async ngOnInit() {
    this.configureButtons();

    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;

    await this.onFilterChanged(this.filter);
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    if (this.userPermissions?.title) {
      this.title = this.userPermissions.title;
    }
    if (this.userPermissions?.is_addnew !== undefined) {
      if (this.userPermissions.is_addnew) {
        this.buttonConfig = {
          name: 'Add New',
          onclickevent: () => this.addNew()
        };
      }
    }
    if (this.userPermissions && this.userPermissions.is_view !== undefined) {
      this.rowBtnConfig = [];
      if (this.userPermissions.is_view) {
        this.rowBtnConfig.push(
          {
            name: 'View',
            class: 'btn-info',
            onclick: (item: any) => this.viewItem(item)
          },
          {
            name: 'Download',
            class: 'btn-primary',
            onclick: (item: any) => this.downloadItem(item)
          }
        );
      }
    }
  }

  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'stock_opening', this.tableHeaders, 'Stock Opening');
  }

  getAll() {
    this.apiService.get('stock-opening')
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }

  addNew() {
    this.tabService.changeMenuType("Add " + this.title, null, 'finance/stock-opening/add', 0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, null, 'finance/stock-opening/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.mService.open(ViewStockOpeningComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('stock-opening/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          this.dataList = data.data;
          this.dataList = [...this.dataList];
        },
        error => {
          console.error('Error deleting item:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.apiService.post('stock-opening/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }
}
