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
import { ViewCountingComponent } from './view-counting/view-counting.component';

@Component({
  selector: 'app-inventory-counting',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './inventory-counting.component.html',
  styleUrls: ['./inventory-counting.component.scss']
})
export class InventoryCountingComponent {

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
  ];

  tableHeaders = [
    
    // { key: 'time', display: 'Time', format:'dateFormat' },
    { key: 'document_no', display: 'No.' },
    { key: 'count_date', display: 'Count Date', format:'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'reference', display: 'Ref.' },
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
  ) { }

  async ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    
    await this.onFilterChanged(this.filter);
  }

  getAll() {
    this.apiService.get('inventory-counting')
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }

  addNew() {
    this.tabService.changeMenuType("Add " + this.title, null, 'finance/inventory-counting/add', 0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, null, 'finance/inventory-counting/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.mService.open(ViewCountingComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('inventory-counting/delete/' + item_id)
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
    this.apiService.post('inventory-counting/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }
}