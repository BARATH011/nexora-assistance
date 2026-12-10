import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ViewquoteComponent } from './viewquote/viewquote.component';
import { AddquoteComponent } from './addquote/addquote.component';
import { TabService } from 'src/app/_services/tab.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { DownloadPdfFilesComponent } from '../download-pdf-files/download-pdf-files.component';

@Component({
  selector: 'purchase-quotation',

  templateUrl: './quotation.component.html',
  styleUrl: './quotation.component.scss'
})
export class QuotationComponent {

  rowBtnConfig = [];
  tableHeaders = [

    { key: 'company_name', display: 'Company' },
    { key: 'quotation_no', display: 'Quotation No' },
    { key: 'name', display: 'Supplier Name' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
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
  enablePdfDownload: boolean = true;
  current_date: any;
  //private menuId = 44; // The ID for this menu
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
    this.masterService.getPquoteDataList().subscribe(dataList => {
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

    }
  }


  addNew() {
    // this.router.navigateByUrl('purchase/quotation/add');
    this.tabService.changeMenuType("Add " + this.title, AddquoteComponent, 'purchase/quotation/add', 0, this.menuId)

  }
  editItem(item: any) {
    // this.router.navigateByUrl('purchase/quotation/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddquoteComponent, 'purchase/quotation/edit/' + item.id, item.id, this.menuId)

  }

  viewItem(item: any) {
    this.modalService.viewDocument('Purchase Quotation', item.id);
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('purchasequotation')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error fetching purchase quotations:', error);
        }
      );
  }

  onFilterChanged(filters: any): void {
    this.loading = true;
    this.loadingService.show();

    this.apiService.post('purchasequotation/search', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loading = false;
          this.loadingService.hide();
        },
        error => {
          this.loading = false;
          this.loadingService.hide();
          console.error('Error filtering purchase quotations:', error);
        }
      );
  }

  deleteItem(item: any): void {
    let res = confirm("Are you sure? \nYou want to delete this record?");
    if (!res) return;

    this.loading = true;
    this.loadingService.show();

    let item_id = item.id;
    this.apiService.get('purchasequotation/delete/' + item_id)
      .subscribe(
        data => {
          this.toastr.success(data.message, 'Success');
          console.log('Purchase quotation successfully deleted:', data);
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

  onPdfDownload() {
    console.log('Download PDF button clicked');
    
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    
    const modalRef = this.mService.open(DownloadPdfFilesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  
    modalRef.componentInstance.documentType = 'purchase_quotations'; 
    
   
    modalRef.componentInstance.selectedFile.subscribe((file: any) => {
      console.log('Selected file:', file);
      modalRef.close();
    });
  }


}
