import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { AddSpareDeliveryComponent } from './add-spare-delivery/add-spare-delivery.component';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'spares-delivery',
  templateUrl: './spare-delivery.component.html',
  styleUrls: ['./spare-delivery.component.scss']
})
export class SpareDeliveryComponent {
  rowBtnConfig: any[] = [];

  tableHeaders = [
    { key: 'delivery_no', display: 'Delivery No' },
    { key: 'name', display: 'Customer' },
    { key: 'service_call_no', display: 'Service Call No' },
    { key: 'delivery_mode', display: 'Deliver By' },
    { key: 'delivery_date', display: 'Delivery Date', format: 'dateFormat' },
    { key: 'is_invoiced', display: 'Invoiced' },
    { key: 'status', display: 'Status' },
  ];

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  loading = false;
  dataList: any = [];
  filter: any = {
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    currentPage: 1,
    totalPage: 1
  };
  public userPermissions: any = {};
  public buttonConfig: any = {};

  constructor(
    private mService: NgbModal,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private loadingService: LoadingService,
  ) {}

  ngOnInit() {
    this.configureButtons();
    this.filter.startDate = this.apiService.getPrevMonth();
    this.filter.endDate = this.apiService.getCurrentDate();
    this.onFilterChanged(this.filter);
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = { name: 'Add New', onclickevent: () => this.addNew() };
    }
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
      });
    }
  }

  addNew() {
    this.tabService.changeMenuType('Add ' + this.title, AddSpareDeliveryComponent, 'service/spare-delivery/add', 0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType('Edit ' + this.title, AddSpareDeliveryComponent, 'service/spare-delivery/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    const modalOptions: NgbModalOptions = { size: 'xl', backdrop: 'static', keyboard: false };
    const modalRef = this.mService.open(AddSpareDeliveryComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item.id;
    modalRef.componentInstance.title = 'View Spare Delivery';
    modalRef.componentInstance.menuId = this.menuId;
  }

  onFilterChanged(filters: any): void {
    this.filter = { ...filters };
    this.loadingService.show();
    this.apiService.post('sparedelivery/search', filters).subscribe({
      next: (data) => {
        this.dataList = data.data;
        this.loadingService.hide();
      },
      error: (error) => {
        console.error(error);
        this.loadingService.hide();
      }
    });
  }
}
