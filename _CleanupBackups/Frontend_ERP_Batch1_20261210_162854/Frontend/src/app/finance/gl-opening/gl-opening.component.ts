import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
// import { ViewGlOpeningComponent } from './view-gl-opening/view-gl-opening.component';
import { format } from 'date-fns';
import { ViewGlOpeningComponent } from './view-gl-opening/view-gl-opening.component';

@Component({
  selector: 'app-gl-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './gl-opening.component.html',
  styleUrls: ['./gl-opening.component.scss']
})
export class GlOpeningComponent {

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
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.deleteItem(item)
    // }
  ];

  tableHeaders = [
    { key: 'document_no', display: 'Document No' },
    { key: 'date', display: 'Document Date', format:'dateFormat' },
    { key: 'opening_balance_account', display: 'G/L Account Code' },
    { key: 'opening_balance_offset', display: 'G/L Account Description' },
    // { key: 'balance_lc', display: 'Balance (LC)', format:'numberFormat' },
    { key: 'ob_lc', display: 'OB (LC)', format:'numberFormat' },
    { key: 'remarks', display: 'Remarks' }
  ];

  // Header level form fields
  headerFields = {
    opening_balance_account: '',
    opening_balance_offset: '',
    date: '',
    ref1: '',
    ref2: '',
    remarks: ''
  };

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
    
    // Set default date for header
    this.headerFields.date = this.apiService.getCurrentDate();
    
    await this.onFilterChanged(this.filter);
  }

  getAll() {
    this.apiService.get('gl-opening')
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }

  addNew() {
    this.tabService.changeMenuType("Add " + this.title, null, 'finance/gl-opening/add', 0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, null, 'finance/gl-opening/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.mService.open(ViewGlOpeningComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = item.id;
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('gl-opening/delete/' + item_id)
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
    this.apiService.post('gl-opening/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
        });
  }

  // Header level form submission
  saveHeader(): void {
    this.loading = true;
    this.apiService.post('gl-opening/save-header', this.headerFields)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          this.loading = false;
          // Refresh data if needed
          this.onFilterChanged(this.filter);
        },
        error => {
          this.toastr.error('Error saving header data', 'Error');
          this.loading = false;
        }
      );
  }

  // Reset header form
  resetHeader(): void {
    this.headerFields = {
      opening_balance_account: '',
      opening_balance_offset: '',
      date: this.apiService.getCurrentDate(),
      ref1: '',
      ref2: '',
      remarks: ''
    };
  }
}