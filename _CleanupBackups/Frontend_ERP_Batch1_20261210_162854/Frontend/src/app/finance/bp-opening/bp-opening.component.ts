import { Component, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { format } from 'date-fns';
import { ViewStockOpeningComponent } from '../stock-opening/view-stock-opening/view-stock-opening.component';
import { ViewBpOpeningComponent } from './view-bp-opening/view-bp-opening.component';

@Component({
  selector: 'app-bp-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './bp-opening.component.html',
  styleUrls: ['./bp-opening.component.scss']
})
export class BpOpeningComponent {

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
    { key: 'document_date', display: 'Document Date', format: 'date' },
    { key: 'posting_date', display: 'Posting Date', format: 'date' },
    { key: 'bp_type', display: 'BP Type' },
    { key: 'opening_balance_account_no', display: 'Opening Balance Account' },
    { key: 'opening_balance_account_name', display: 'Account Name' },
    { key: 'ref_no1', display: 'Ref 1' },
    { key: 'ref_no2', display: 'Ref 2' },
    { key: 'remarks', display: 'Remarks' }
  ];


  // Header level form fields
  headerFields = {
    posting_date: '',
    document_no: '',
    ref_no: '',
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
  paginationInfo: { totalPages: any; totalRecords: any; currentPage: any; perPage: any; };
  cdr: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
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
    
    this.headerFields.posting_date = this.apiService.getCurrentDate();
    
    await this.onFilterChanged(this.filter);
  }

    formatDate(dateString: string): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      return format(date, 'dd-MM-yyyy');
    } catch (error) {
      return '';
    }
  }


 getAll() {
  this.apiService.get('bp-opening')
    .subscribe(
      data => {
        if (data.data && data.data.records) {
          const formattedRecords = data.data.records.map((item: any) => ({
            ...item,
            document_date: this.formatDate(item.document_date),
            posting_date: this.formatDate(item.posting_date)
          }));
          
          this.dataList = {
            ...data.data,
            records: formattedRecords
          };
        } else if (data.data && Array.isArray(data.data)) {
          this.dataList = data.data.map((item: any) => ({
            ...item,
            document_date: this.formatDate(item.document_date),
            posting_date: this.formatDate(item.posting_date)
          }));
        } else if (Array.isArray(data)) {
          this.dataList = data.map((item: any) => ({
            ...item,
            document_date: this.formatDate(item.document_date),
            posting_date: this.formatDate(item.posting_date)
          }));
        } else {
          this.dataList = data.data || [];
        }
      });
}

  addNew() {
    this.tabService.changeMenuType("Add " + this.title, null, 'finance/bp-opening/add', 0, this.menuId);
  }

  editItem(item: any) {
    this.tabService.changeMenuType("Edit " + this.title, null, 'finance/bp-opening/edit/' + item.id, item.id, this.menuId);
  }

  viewItem(item: any) {
     const modalOptions = {
          keyboard: false,
          size: 'xl'
        };
    
        const modalRef = this.mService.open(ViewBpOpeningComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.document_id = item.id;
  }

  deleteItem(item: any): void {
    let item_id = item.id;
    this.apiService.get('bp-opening/delete/' + item_id)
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
  this.loading = true;
  this.apiService.post('bp-opening/search', filters)
    .subscribe(
      data => {
     
        if (data.data && data.data.records) {
      
          const formattedRecords = data.data.records.map((item: any) => ({
            ...item,
            document_date: this.formatDate(item.document_date),
            posting_date: this.formatDate(item.posting_date)
          }));
          
    
          this.dataList = {
            ...data.data,
            records: formattedRecords
          };
        } 
        else if (data.data && Array.isArray(data.data)) {
          this.dataList = data.data.map((item: any) => ({
            ...item,
            document_date: this.formatDate(item.document_date),
            posting_date: this.formatDate(item.posting_date)
          }));
        } 
      
        else if (Array.isArray(data)) {
          this.dataList = data.map((item: any) => ({
            ...item,
            document_date: this.formatDate(item.document_date),
            posting_date: this.formatDate(item.posting_date)
          }));
        } 
  
        else {
          this.dataList = data.data || [];
        }
        
        this.loading = false;
      },
      error => {
        console.error('Error filtering data:', error);
        this.loading = false;
      }
    );
}

  

  saveHeader(): void {
    this.loading = true;
    this.apiService.post('bp-opening/save-header', this.headerFields)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          this.loading = false;
          this.onFilterChanged(this.filter);
        },
        error => {
          this.toastr.error('Error saving header data', 'Error');
          this.loading = false;
        }
      );
  }

  resetHeader(): void {
    this.headerFields = {
      posting_date: this.apiService.getCurrentDate(),
      document_no: '',
      ref_no: '',
      remarks: ''
    };
  }
}